import { and, eq, inArray, like, ne } from "drizzle-orm";
import { MAX_ACTIVE_THEMES, THEME_CREATE_FEE } from "../../../shared/economy";
import { normalizeHex } from "../../../shared/theme-css";
import { deriveColors } from "../../../shared/theme-derive";
import type { DerivedThemeData, ThemeEditor } from "../../../shared/theme-data";
import {
  type CreateThemeInput,
  createThemeSchema,
  type UpdateThemeInput,
  userThemePriceProblem,
} from "../../../shared/theme-schema";
import { colorFields } from "../../../shared/theme-tokens";
import {
  officialFxLabels,
  officialThemeIds,
  officialThemeText,
  type ThemeId,
} from "../../../shared/themes";
import { type Locale, locales } from "../../../shared/i18n";
import type { DbOrTx } from "../../db/client";
import { coinLedger, themeSales, themes, userItems } from "../../db/schema";
import {
  ConflictError,
  InsufficientCoinsError,
  ItemNotOwnedError,
  NotFoundError,
  ValidationError,
} from "../../errors";
import { logActivity } from "../activity";
import type { ServiceContext } from "../infra/context";
import { reconcileWallet } from "../economy";
import { grantItemIn, ownedIds } from "../items";
import { balanceOf } from "../shop";
import {
  assertReadable,
  type EffectiveTheme,
  exemptionsFor,
  getTheme,
  resolveDerived,
  themeRow,
  themeTexts,
  toSummary,
} from ".";
import { msg } from "../../../shared/i18n";

// Temas derivados: os dos perfis (com taxa para criar e repasse nas vendas) e os da casa (do
// admin, sem dono). Todo derivado vem de um oficial (a base): herda forma, fontes e efeitos e muda
// as cores (e, se quiser, os sons). Ciclo de vida: rascunho (editável, já usável pelo criador) →
// publicado (à venda e imutável para o criador; só o admin edita) → despublicado ou oculto.

type ThemeRow = typeof themes.$inferSelect;

/** Nome comparável: minúsculo, sem acento e sem espaços repetidos. */
export function nameKey(name: string): string {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const officialNameKeys = new Set(
  officialThemeIds.flatMap((id) =>
    locales.map((locale) => nameKey(officialThemeText(id, locale).name)),
  ),
);

function assertNameFree(db: DbOrTx, name: string, exceptId?: ThemeId): void {
  const key = nameKey(name);
  const taken =
    officialNameKeys.has(key) ||
    db
      .select({ id: themes.id })
      .from(themes)
      .where(
        exceptId ? and(eq(themes.nameKey, key), ne(themes.id, exceptId)) : eq(themes.nameKey, key),
      )
      .get() !== undefined;
  if (taken) throw new ConflictError(msg("theme.nameTaken", { name }));
}

/** Próximo id de derivado: `u-1`, `u-2`… */
function nextThemeId(db: DbOrTx): ThemeId {
  const ids = db
    .select({ id: themes.id })
    .from(themes)
    .where(like(themes.id, "u-%"))
    .all()
    .map((row) => Number(row.id.slice(2)))
    .filter(Number.isFinite);
  return `u-${Math.max(0, ...ids) + 1}`;
}

/** A base de um derivado: sempre um oficial. */
function baseTheme(db: DbOrTx, baseId: ThemeId): EffectiveTheme {
  const base = getTheme(db, baseId);
  if (!base) throw new NotFoundError(msg("theme.baseNotFound"));
  if (base.kind !== "official") throw new ValidationError(msg("theme.baseMustBeOfficial"));
  return base;
}

/** As cores do derivado: as da base (ou as atuais) com as do pedido por cima. */
function mergeColors(
  locale: Locale,
  base: EffectiveTheme,
  current: Record<string, string>,
  patch: Record<string, string> = {},
): Record<string, string> {
  const baseTokens = base.colors[base.mode] ?? {};
  const next = { ...current };
  for (const [token, value] of Object.entries(patch)) {
    if (!(token in baseTokens))
      throw new ValidationError(
        msg("theme.notAColorOf", { token, base: themeTexts(base, locale).name }),
      );
    next[token] = normalizeHex(value);
  }
  return next;
}

function derivedRow(db: DbOrTx, id: ThemeId): ThemeRow & { data: DerivedThemeData } {
  const row = themeRow(db, id);
  if (!row || row.kind === "official") throw new NotFoundError(msg("theme.notFound"));
  return row as ThemeRow & { data: DerivedThemeData };
}

/** O tema é do perfil (criador); o admin passa em `asAdmin`. */
function assertCanManage(ctx: ServiceContext, row: ThemeRow, asAdmin: boolean): void {
  if (asAdmin) return;
  if (row.ownerId !== ctx.userId) throw new NotFoundError(msg("theme.notFound"));
}

function debitFee(tx: DbOrTx, ctx: ServiceContext, themeId: ThemeId, name: string): void {
  const balance = balanceOf({ db: tx, userId: ctx.userId });
  if (balance < THEME_CREATE_FEE) throw new InsufficientCoinsError(THEME_CREATE_FEE, balance);
  tx.insert(coinLedger)
    .values({
      userId: ctx.userId,
      amount: -THEME_CREATE_FEE,
      reason: "theme_create",
      refKey: `theme:${themeId}`,
      details: { title: name },
      createdAt: ctx.now.toISOString(),
    })
    .run();
}

function assertUnderLimit(db: DbOrTx, ownerId: string): void {
  const active = db
    .select({ id: themes.id })
    .from(themes)
    .where(and(eq(themes.ownerId, ownerId), inArray(themes.status, ["draft", "published"])))
    .all().length;
  if (active >= MAX_ACTIVE_THEMES) {
    throw new ConflictError(msg("theme.tooMany", { max: MAX_ACTIVE_THEMES }));
  }
}

/** Grava um derivado novo (a taxa e a posse ficam com quem chama). */
function insertDerived(
  tx: DbOrTx,
  ctx: ServiceContext,
  input: {
    id: ThemeId;
    kind: "user" | "house";
    base: EffectiveTheme;
    data: DerivedThemeData;
    variantOf?: ThemeId;
  },
): void {
  assertNameFree(tx, input.data.name);
  assertReadable(input.data.colors, exemptionsFor(input.base.id));
  tx.insert(themes)
    .values({
      id: input.id,
      kind: input.kind,
      ownerId: input.kind === "user" ? ctx.userId : null,
      baseThemeId: input.base.id,
      variantOf: input.variantOf ?? null,
      status: "draft",
      nameKey: nameKey(input.data.name),
      data: input.data as unknown as Record<string, unknown>,
    })
    .run();
}

/**
 * Cria um tema a partir de um oficial. Um perfil paga a taxa e precisa ter a base; o tema nasce em
 * rascunho, já do criador (e utilizável por ele). O admin cria temas da casa (`house`), sem taxa.
 */
export function createTheme(
  ctx: ServiceContext,
  raw: CreateThemeInput,
  { house = false }: { house?: boolean } = {},
): ThemeEditor {
  const input = createThemeSchema.parse(raw);
  if (!house) reconcileWallet(ctx);
  const id = ctx.db.transaction((tx) => {
    const base = baseTheme(tx, input.baseId);
    if (!house) {
      if (!ownedIds({ db: tx, userId: ctx.userId }, "theme").has(base.id)) {
        throw new ItemNotOwnedError(
          msg("theme.needsBaseToCreate", { base: themeTexts(base, ctx.locale).name }),
        );
      }
      if (input.price !== null) {
        const problem = userThemePriceProblem(input.price);
        if (problem) throw new ValidationError(problem);
      }
      assertUnderLimit(tx, ctx.userId);
    }
    const themeId = nextThemeId(tx);
    const data: DerivedThemeData = {
      name: input.name,
      description: input.description,
      price: input.price,
      colors: mergeColors(
        ctx.locale,
        base,
        deriveColors(base.colors[base.mode] ?? {}, input.seeds ?? {}),
        input.colors,
      ),
      sounds: input.sounds,
    };
    insertDerived(tx, ctx, { id: themeId, kind: house ? "house" : "user", base, data });
    if (!house) {
      debitFee(tx, ctx, themeId, input.name);
      grantItemIn(tx, ctx, ctx.userId, { kind: "theme", itemId: themeId }, "creator");
    }
    logActivity(tx, ctx, "theme.create", { themeId, baseId: base.id, house });
    return themeId;
  });
  return getDerivedEditor(ctx, id, { asAdmin: house });
}

/**
 * Edita um derivado. O criador só mexe no rascunho (publicado não muda: crie uma variante); o
 * admin (`asAdmin`) edita qualquer um, e a mudança vale para quem já comprou.
 */
export function updateTheme(
  ctx: ServiceContext,
  id: ThemeId,
  patch: UpdateThemeInput,
  { asAdmin = false }: { asAdmin?: boolean } = {},
): ThemeEditor {
  ctx.db.transaction((tx) => {
    const row = derivedRow(tx, id);
    assertCanManage(ctx, row, asAdmin);
    if (!asAdmin && row.status !== "draft") {
      throw new ConflictError(msg("theme.publishedImmutable"));
    }
    const base = baseTheme(tx, row.baseThemeId);
    const data: DerivedThemeData = { ...row.data };
    if (patch.name !== undefined) {
      assertNameFree(tx, patch.name, id);
      data.name = patch.name;
    }
    if (patch.description !== undefined) data.description = patch.description;
    if (patch.price !== undefined) {
      if (row.kind === "user" && patch.price !== null) {
        const problem = userThemePriceProblem(patch.price);
        if (problem) throw new ValidationError(problem);
      }
      if (row.status === "published" && patch.price === null) {
        throw new ValidationError(msg("theme.forSaleNeedsPrice"));
      }
      data.price = patch.price;
    }
    if (patch.seeds) data.colors = deriveColors(base.colors[base.mode] ?? {}, patch.seeds);
    if (patch.colors) data.colors = mergeColors(ctx.locale, base, data.colors, patch.colors);
    if (patch.sounds !== undefined) data.sounds = patch.sounds;
    assertReadable(
      resolveDerived({ ...row, data: data as never }, base).colors[base.mode]!,
      exemptionsFor(base.id),
    );

    tx.update(themes)
      .set({ data: data as unknown as Record<string, unknown>, nameKey: nameKey(data.name) })
      .where(eq(themes.id, id))
      .run();
    logActivity(tx, ctx, "theme.update", {
      themeId: id,
      fields: Object.keys(patch),
      ...(patch.name !== undefined && { name: patch.name }),
      ...(patch.price !== undefined && { price: patch.price }),
      asAdmin,
    });
  });
  return getDerivedEditor(ctx, id, { asAdmin });
}

/** Põe à venda (rascunho ou despublicado → publicado). Precisa de preço. */
export function publishTheme(
  ctx: ServiceContext,
  id: ThemeId,
  { asAdmin = false }: { asAdmin?: boolean } = {},
): ThemeEditor {
  ctx.db.transaction((tx) => {
    const row = derivedRow(tx, id);
    assertCanManage(ctx, row, asAdmin);
    if (row.status === "hidden") throw new ConflictError(msg("theme.hiddenByAdmin"));
    if (row.status === "published") return;
    const problem =
      row.kind === "user"
        ? userThemePriceProblem(row.data.price)
        : row.data.price === null
          ? msg("theme.setPriceToPublish")
          : null;
    if (problem) throw new ValidationError(problem);
    tx.update(themes)
      .set({ status: "published", publishedAt: row.publishedAt ?? ctx.now.toISOString() })
      .where(eq(themes.id, id))
      .run();
    logActivity(tx, ctx, "theme.publish", { themeId: id });
  });
  return getDerivedEditor(ctx, id, { asAdmin });
}

/** Tira da loja (quem comprou continua com ele). */
export function unpublishTheme(
  ctx: ServiceContext,
  id: ThemeId,
  { asAdmin = false }: { asAdmin?: boolean } = {},
): ThemeEditor {
  ctx.db.transaction((tx) => {
    const row = derivedRow(tx, id);
    assertCanManage(ctx, row, asAdmin);
    if (row.status !== "published") throw new ConflictError(msg("theme.notForSale"));
    tx.update(themes).set({ status: "unpublished" }).where(eq(themes.id, id)).run();
    logActivity(tx, ctx, "theme.unpublish", { themeId: id });
  });
  return getDerivedEditor(ctx, id, { asAdmin });
}

/** O admin oculta (ou volta a mostrar) um derivado. Quem já comprou continua com ele. */
export function setThemeHidden(ctx: ServiceContext, id: ThemeId, hidden: boolean): ThemeEditor {
  ctx.db.transaction((tx) => {
    const row = derivedRow(tx, id);
    if (hidden === (row.status === "hidden")) return;
    // Ao voltar, fica despublicado: o criador (ou o admin, num da casa) decide se põe à venda.
    const status = hidden ? "hidden" : "unpublished";
    tx.update(themes).set({ status }).where(eq(themes.id, id)).run();
    logActivity(tx, ctx, hidden ? "theme.hide" : "theme.unhide", { themeId: id });
  });
  return getDerivedEditor(ctx, id, { asAdmin: true });
}

/** Exclui um rascunho (nunca vendido). A taxa não volta. */
export function deleteDraft(
  ctx: ServiceContext,
  id: ThemeId,
  { asAdmin = false }: { asAdmin?: boolean } = {},
): void {
  ctx.db.transaction((tx) => {
    const row = derivedRow(tx, id);
    assertCanManage(ctx, row, asAdmin);
    if (row.status !== "draft") {
      throw new ConflictError(msg("theme.onlyDraftDelete"));
    }
    const sold = tx
      .select({ id: themeSales.id })
      .from(themeSales)
      .where(eq(themeSales.themeId, id))
      .get();
    if (sold) throw new ConflictError(msg("theme.alreadySold"));
    tx.delete(userItems)
      .where(and(eq(userItems.kind, "theme"), eq(userItems.itemId, id)))
      .run();
    tx.delete(themes).where(eq(themes.id, id)).run();
    logActivity(tx, ctx, "theme.delete", { themeId: id });
  });
}

/**
 * Variante de um tema publicado: um rascunho novo com o mesmo conteúdo (outro item, vendido à
 * parte; quem comprou o original não ganha a variante). Custa a taxa de novo.
 */
export function createVariant(ctx: ServiceContext, id: ThemeId): ThemeEditor {
  const source = derivedRow(ctx.db, id);
  assertCanManage(ctx, source, false);
  if (source.status === "draft") {
    throw new ConflictError(msg("theme.draftNoVariant"));
  }
  reconcileWallet(ctx);
  const variantId = ctx.db.transaction((tx) => {
    assertUnderLimit(tx, ctx.userId);
    const base = baseTheme(tx, source.baseThemeId);
    const themeId = nextThemeId(tx);
    let name = source.data.name;
    for (let n = 2; ; n++) {
      const candidate = `${source.data.name.slice(0, 25)} ${n}`;
      if (!themeNameTaken(tx, candidate)) {
        name = candidate;
        break;
      }
    }
    insertDerived(tx, ctx, {
      id: themeId,
      kind: "user",
      base,
      data: { ...source.data, name },
      variantOf: id,
    });
    debitFee(tx, ctx, themeId, name);
    grantItemIn(tx, ctx, ctx.userId, { kind: "theme", itemId: themeId }, "creator");
    logActivity(tx, ctx, "theme.variant", { themeId, variantOf: id });
    return themeId;
  });
  return getDerivedEditor(ctx, variantId);
}

function themeNameTaken(db: DbOrTx, name: string): boolean {
  try {
    assertNameFree(db, name);
    return false;
  } catch {
    return true;
  }
}

/** O editor de um derivado (do criador, ou do admin). */
export function getDerivedEditor(
  ctx: ServiceContext,
  id: ThemeId,
  { asAdmin = false }: { asAdmin?: boolean } = {},
): ThemeEditor {
  const row = derivedRow(ctx.db, id);
  assertCanManage(ctx, row, asAdmin);
  const base = baseTheme(ctx.db, row.baseThemeId);
  const theme = resolveDerived(row, base);
  const baseTokens = base.colors[base.mode] ?? {};
  const fxLabels = officialFxLabels(base.id, ctx.locale);
  return {
    theme: toSummary(ctx, theme, ownedIds(ctx, "theme")),
    status: row.status,
    colors: colorFields(theme.colors[theme.mode] ?? {}, fxLabels, ctx.locale).map((field) =>
      Object.assign(field, {
        defaultValue: baseTokens[field.token] ?? null,
        edited: field.value !== baseTokens[field.token],
        defaultChanged: false,
      }),
    ),
    defaults: null,
    contrastExempt: exemptionsFor(base.id),
    sounds: row.data.sounds ?? null,
  };
}

/**
 * Ponto de partida de um tema novo: as cores de um oficial no formato do editor (o padrão de cada
 * cor é a da base). Não cria nada nem cobra: o perfil monta o tema com prévia e só então cria.
 */
export function getThemeTemplate(ctx: ServiceContext, baseId: ThemeId): ThemeEditor {
  const base = baseTheme(ctx.db, baseId);
  const tokens = base.colors[base.mode] ?? {};
  const fxLabels = officialFxLabels(base.id, ctx.locale);
  return {
    theme: toSummary(ctx, base, ownedIds(ctx, "theme")),
    status: "draft",
    colors: colorFields(tokens, fxLabels, ctx.locale).map((field) =>
      Object.assign(field, { defaultValue: field.value, edited: false, defaultChanged: false }),
    ),
    defaults: null,
    contrastExempt: exemptionsFor(base.id),
    sounds: null,
  };
}
