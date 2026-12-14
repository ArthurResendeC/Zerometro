import { eq, sql } from "drizzle-orm";
import {
  type PurchaseInput,
  type Shop,
  type ShopItem,
  isSoundPackId,
  soundPackIds,
  soundPackPrices,
  soundPackText,
} from "../../shared/items";
import { coinLedger, themeSales, user } from "../db/schema";
import type { DbOrTx } from "../db/client";
import { ConflictError, InsufficientCoinsError, ItemNotOwnedError, NotFoundError } from "../errors";
import type { ServiceContext, UserScope } from "./infra/context";
import { creatorShare } from "../../shared/economy";
import { reconcileWallet } from "./economy";
import { grantItemIn, ownedIds } from "./items";
import { type EffectiveTheme, getTheme, listThemes, priceNow, themeTexts } from "./themes";
import { msg } from "../../shared/i18n";

// Loja: vitrine de temas e pacotes de som, e a compra (débito no livro-razão + posse, numa
// transação só). Os preços dos temas vêm do catálogo (services/themes.ts); os dos pacotes de som,
// de shared/items.ts.

export function balanceOf({ db, userId }: UserScope): number {
  const row = db
    .select({ total: sql<number>`coalesce(sum(${coinLedger.amount}), 0)`.mapWith(Number) })
    .from(coinLedger)
    .where(eq(coinLedger.userId, userId))
    .get();
  return row?.total ?? 0;
}

/** A vitrine: o que está à venda, mais o que o perfil já tem (mesmo se não estiver à venda). */
export function getShop(ctx: ServiceContext): Shop {
  reconcileWallet(ctx);
  const ownedPacks = ownedIds(ctx, "sound_pack");
  const items: ShopItem[] = [
    ...listThemes(ctx).map((theme) => ({
      kind: "theme" as const,
      id: theme.id,
      name: theme.name,
      description: theme.description,
      price: theme.price,
      owned: theme.owned,
    })),
    ...soundPackIds.map((id) => {
      const { name, description } = soundPackText(id, ctx.locale);
      return {
        kind: "sound_pack" as const,
        id,
        name,
        description,
        price: soundPackPrices[id],
        owned: ownedPacks.has(id),
      };
    }),
  ].filter((item) => item.price !== null || item.owned);
  return { balance: balanceOf(ctx), items };
}

interface ForSale {
  name: string;
  price: number;
  /** Num derivado: o tema (para o repasse e a regra da base). */
  theme?: EffectiveTheme;
}

/** Nome e preço de agora de um item; lança se não existe ou não está à venda. */
function itemForSale(ctx: ServiceContext, input: PurchaseInput): ForSale {
  if (input.kind === "theme") {
    const theme = getTheme(ctx.db, input.itemId);
    if (!theme) throw new NotFoundError(msg("theme.notFound"));
    if (theme.kind !== "official" && theme.ownerId === ctx.userId) {
      throw new ConflictError(msg("shop.yours", { name: theme.name }));
    }
    const price = priceNow(ctx.db, theme, ctx.now, ctx.timeZone);
    const { name } = themeTexts(theme, ctx.locale);
    if (price === null) throw new ConflictError(msg("shop.notForSale", { name }));
    return { name, price, theme };
  }
  if (!isSoundPackId(input.itemId)) throw new NotFoundError(msg("soundPack.notFound"));
  const price = soundPackPrices[input.itemId];
  const { name } = soundPackText(input.itemId, ctx.locale);
  if (price === null) throw new ConflictError(msg("shop.notForSale", { name }));
  return { name, price };
}

/**
 * Compra um item: confere que está à venda, que o perfil ainda não tem (e, num derivado, que tem a
 * base) e que o saldo dá, e então debita e concede (com o pacote de som, se for tema oficial) na
 * mesma transação. Num tema de perfil, o criador recebe a parte dele no mesmo instante; o resto
 * da venda sai de circulação.
 */
export function purchaseItem(ctx: ServiceContext, input: PurchaseInput): Shop {
  const { name, price, theme } = itemForSale(ctx, input);
  // Saldo em dia com as sessões e conquistas antes de decidir.
  reconcileWallet(ctx);

  ctx.db.transaction((tx) => {
    const scope = { db: tx, userId: ctx.userId };
    if (ownedIds(scope, input.kind).has(input.itemId)) {
      throw new ConflictError(msg("shop.alreadyOwned", { name }));
    }
    if (theme && theme.kind !== "official" && !ownedIds(scope, "theme").has(theme.baseId)) {
      const base = getTheme(tx, theme.baseId);
      throw new ItemNotOwnedError(
        msg("shop.needsBase", {
          name,
          base: base ? themeTexts(base, ctx.locale).name : theme.baseId,
        }),
      );
    }
    const balance = balanceOf(scope);
    if (balance < price) throw new InsufficientCoinsError(price, balance);
    const [purchase] = tx
      .insert(coinLedger)
      .values({
        userId: ctx.userId,
        amount: -price,
        reason: "purchase",
        refKey: `${input.kind}:${input.itemId}`,
        details: { title: name },
        createdAt: ctx.now.toISOString(),
      })
      .returning({ id: coinLedger.id })
      .all();
    grantItemIn(tx, ctx, ctx.userId, input, "purchase");
    if (theme && theme.kind !== "official") recordSale(tx, ctx, theme, price, purchase!.id);
  });
  return getShop(ctx);
}

/**
 * A venda de um derivado: o repasse ao criador (`theme_sale`, se o tema tem dono) e o registro em
 * `theme_sales` (base do reembolso e do aviso ao criador).
 */
function recordSale(
  tx: DbOrTx,
  ctx: ServiceContext,
  theme: EffectiveTheme,
  price: number,
  purchaseEntryId: number,
): void {
  const share = theme.ownerId ? creatorShare(price) : 0;
  let saleEntryId: number | null = null;
  if (theme.ownerId && share > 0) {
    const buyer = tx
      .select({ handle: user.handle, name: user.name })
      .from(user)
      .where(eq(user.id, ctx.userId))
      .get();
    const [entry] = tx
      .insert(coinLedger)
      .values({
        userId: theme.ownerId,
        amount: share,
        reason: "theme_sale",
        refKey: `theme_sale:${theme.id}:${ctx.userId}`,
        details: {
          title: theme.name,
          buyer: buyer?.handle ? `@${buyer.handle}` : (buyer?.name ?? null),
        },
        createdAt: ctx.now.toISOString(),
      })
      .returning({ id: coinLedger.id })
      .all();
    saleEntryId = entry!.id;
  }
  tx.insert(themeSales)
    .values({
      themeId: theme.id,
      buyerId: ctx.userId,
      creatorId: theme.ownerId,
      price,
      creatorShare: share,
      purchaseEntryId,
      saleEntryId,
      createdAt: ctx.now.toISOString(),
    })
    .run();
}
