import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { ThemeSaleNotice } from "../../../shared/theme-data";
import { themeSales, user } from "../../db/schema";
import type { ServiceContext } from "../infra/context";
import { getTheme } from ".";

// Avisos de venda ao criador: cada venda de um tema dele fica pendente até ele ver (o toast).

/** As vendas que o criador ainda não viu, da mais antiga para a mais nova. */
export function pendingSales(ctx: ServiceContext): ThemeSaleNotice[] {
  const rows = ctx.db
    .select({
      id: themeSales.id,
      themeId: themeSales.themeId,
      share: themeSales.creatorShare,
      createdAt: themeSales.createdAt,
      buyerHandle: user.handle,
      buyerName: user.name,
    })
    .from(themeSales)
    .innerJoin(user, eq(user.id, themeSales.buyerId))
    .where(and(eq(themeSales.creatorId, ctx.userId), isNull(themeSales.notifiedAt)))
    .orderBy(asc(themeSales.id))
    .limit(50)
    .all();
  const names = new Map<string, string>();
  return rows.map((row) => {
    if (!names.has(row.themeId)) names.set(row.themeId, getTheme(ctx.db, row.themeId)?.name ?? "");
    return {
      id: row.id,
      themeId: row.themeId,
      themeName: names.get(row.themeId)!,
      buyer: row.buyerHandle ? `@${row.buyerHandle}` : row.buyerName,
      coins: row.share,
      at: row.createdAt,
    };
  });
}

/** Marca os avisos como vistos (só os do próprio criador). */
export function acknowledgeSales(ctx: ServiceContext, ids: number[]): void {
  if (ids.length === 0) return;
  ctx.db
    .update(themeSales)
    .set({ notifiedAt: ctx.now.toISOString() })
    .where(
      and(
        eq(themeSales.creatorId, ctx.userId),
        inArray(themeSales.id, ids),
        isNull(themeSales.notifiedAt),
      ),
    )
    .run();
}
