import { createHash } from "node:crypto";
import { asc, eq, inArray, isNotNull } from "drizzle-orm";
import type { SoundPackId } from "../../../shared/items";
import type { SoundPack } from "../../../shared/sounds";
import type { ColorTokens } from "../../../shared/theme-colors";
import {
  contrastProblems,
  MIN_TEXT_CONTRAST,
  officialContrastExemptions,
} from "../../../shared/theme-contrast";
import { normalizeHex, renderThemeCss } from "../../../shared/theme-css";
import type { OfficialThemePatch } from "../../../shared/theme-schema";
import { colorFields } from "../../../shared/theme-tokens";
import type {
  DerivedThemeData,
  OfficialThemeOverrides,
  OfficialThemeSeed,
  ThemeEditor,
  ThemeKind,
  ThemeStatus,
} from "../../../shared/theme-data";
import {
  inSeason,
  isOfficialThemeId,
  officialFxLabels,
  type OfficialThemeId,
  officialThemeIds,
  officialThemes,
  officialThemeText,
  type ThemeCategory,
  type ThemeCreator,
  type ThemeId,
  type ThemeMode,
  type ThemeSummary,
  type ThemeTier,
} from "../../../shared/themes";
import type { GroupMemberTheme } from "../../../shared/group";
import type { DbOrTx } from "../../db/client";
import { themes, user } from "../../db/schema";
import { ConflictError, NotFoundError, ValidationError } from "../../errors";
import { logActivity } from "../activity";
import type { ServiceContext, UserScope } from "../infra/context";
import { ownedIds } from "../items";
import { type Locale, msg } from "../../../shared/i18n";

// Catálogo de temas: o que vale para cada um (seed + edições do admin, ou o conteúdo do derivado)
// e o CSS de cores, montado aqui a partir dos dados validados (src/shared/theme-css.ts).

type ThemeRow = typeof themes.$inferSelect;

/** Um tema resolvido: o que a interface mostra e o CSS que ele aplica. */
export interface EffectiveTheme {
  id: ThemeId;
  kind: ThemeKind;
  status: ThemeStatus;
  ownerId: string | null;
  baseId: OfficialThemeId;
  variantOf: ThemeId | null;
  name: string;
  description: string;
  category: ThemeCategory | null;
  tier: ThemeTier;
  /** O modo que o app usa (o primeiro do tema). */
  mode: ThemeMode;
  themeColor: string | null;
  swatch: readonly [string, string, string];
  fontsHref: string | null;
  season: readonly number[] | null;
  /** Preço de tabela (sem olhar a temporada); null = não está à venda. */
  listPrice: number | null;
  soundPack: SoundPackId;
  /** Sons próprios (só nos derivados que trocaram os da base). */
  sounds: SoundPack | null;
  /** Cores completas de cada modo que o tema define. */
  colors: Partial<Record<ThemeMode, ColorTokens>>;
  css: string;
  version: string;
}

function cssFor(id: string, colors: EffectiveTheme["colors"]): { css: string; version: string } {
  const css = Object.entries(colors)
    .map(([mode, tokens]) => renderThemeCss(id, mode as ThemeMode, tokens))
    .join("");
  return { css, version: hashOf(css) };
}

const hashOf = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 12);

/** Oficial: o seed com as edições do admin por cima (as cores, no modo que o app usa). */
function resolveOfficial(row: ThemeRow, seed: OfficialThemeSeed): EffectiveTheme {
  const overrides = row.data as OfficialThemeOverrides;
  const { def } = seed;
  const mode = def.modes[0]!;
  const colors = { ...seed.colors };
  if (overrides.colors && colors[mode]) {
    colors[mode] = {
      ...colors[mode],
      ...Object.fromEntries(Object.entries(overrides.colors).map(([k, o]) => [k, o.value])),
    };
  }
  return {
    id: row.id,
    kind: "official",
    status: row.status,
    ownerId: null,
    baseId: row.baseThemeId as OfficialThemeId,
    variantOf: null,
    name: overrides.name ?? def.name,
    description: overrides.description ?? def.description,
    category: def.category,
    tier: def.tier,
    mode,
    themeColor: def.themeColor[mode] ?? null,
    swatch: def.swatch,
    fontsHref: def.fontsHref,
    season: overrides.season !== undefined ? overrides.season : (def.season ?? null),
    listPrice: overrides.price !== undefined ? overrides.price : def.price,
    soundPack: def.soundPack,
    sounds: null,
    colors,
    ...cssFor(row.id, colors),
  };
}

/**
 * Derivado: forma, fontes e efeitos da base; as cores dele por cima das da base (uma cor que o
 * repo acrescentar depois na base vem da base; uma que a base perder, sai).
 */
export function resolveDerived(row: ThemeRow, base: EffectiveTheme): EffectiveTheme {
  const data = row.data as unknown as DerivedThemeData;
  const baseTokens = base.colors[base.mode] ?? {};
  const tokens = Object.fromEntries(
    Object.entries(baseTokens).map(([token, value]) => [token, data.colors?.[token] ?? value]),
  );
  const colors = { [base.mode]: tokens };
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    ownerId: row.ownerId,
    baseId: base.id as OfficialThemeId,
    variantOf: row.variantOf,
    name: data.name,
    description: data.description,
    category: null,
    tier: base.tier,
    mode: base.mode,
    themeColor: tokens["--background"] ?? null,
    swatch: [tokens["--background"]!, tokens["--card"]!, tokens["--primary"]!],
    fontsHref: base.fontsHref,
    season: null,
    listPrice: data.price,
    soundPack: base.soundPack,
    sounds: data.sounds ?? null,
    colors,
    ...cssFor(row.id, colors),
  };
}

/** Resolve uma linha; os derivados precisam da base (resolvida, com as edições do admin). */
function resolve(row: ThemeRow, bases: Map<string, EffectiveTheme>): EffectiveTheme | null {
  if (row.kind === "official") return row.seed ? resolveOfficial(row, row.seed) : null;
  const base = bases.get(row.baseThemeId);
  return base ? resolveDerived(row, base) : null;
}

function officialBases(db: DbOrTx, ids?: string[]): Map<string, EffectiveTheme> {
  const rows = db
    .select()
    .from(themes)
    .where(ids ? inArray(themes.id, ids) : eq(themes.kind, "official"))
    .all();
  return new Map(
    rows.flatMap((row) =>
      row.kind === "official" && row.seed ? [[row.id, resolveOfficial(row, row.seed)]] : [],
    ),
  );
}

export function themeRow(db: DbOrTx, id: ThemeId): ThemeRow | undefined {
  return db.select().from(themes).where(eq(themes.id, id)).get();
}

/** Um tema pelo id (de qualquer status); undefined se não existe. */
export function getTheme(db: DbOrTx, id: ThemeId): EffectiveTheme | undefined {
  const row = themeRow(db, id);
  if (!row) return undefined;
  return resolve(row, officialBases(db, [row.baseThemeId])) ?? undefined;
}

/** Oficiais na ordem do registro; os outros depois, do mais antigo ao mais novo. */
const officialRank = new Map<string, number>(officialThemeIds.map((id, i) => [id, i]));
const rank = (theme: EffectiveTheme) => officialRank.get(theme.id) ?? officialThemeIds.length;

/** Criadores suspensos: os temas deles saem da loja (quem comprou continua com eles). */
function disabledUsers(db: DbOrTx): Set<string> {
  return new Set(
    db
      .select({ id: user.id })
      .from(user)
      .where(isNotNull(user.disabledAt))
      .all()
      .map((row) => row.id),
  );
}

/** O derivado está na loja: publicado e com o criador ativo (os da casa não têm criador). */
function onSale(theme: EffectiveTheme, disabled: Set<string>): boolean {
  if (theme.kind === "official") return true;
  return theme.status === "published" && !(theme.ownerId && disabled.has(theme.ownerId));
}

/**
 * Quem vê um tema: os oficiais e os derivados à venda, todo mundo; os outros, o criador e quem tem.
 */
function canSee(theme: EffectiveTheme, userId: string, owned: Set<string>, disabled: Set<string>) {
  return onSale(theme, disabled) || theme.ownerId === userId || owned.has(theme.id);
}

/** Os temas que o perfil pode ver no catálogo. */
function visibleThemes(scope: UserScope, owned: Set<string>): EffectiveTheme[] {
  const rows = scope.db.select().from(themes).orderBy(asc(themes.createdAt), asc(themes.id)).all();
  const bases = officialBases(scope.db);
  const disabled = disabledUsers(scope.db);
  return rows
    .flatMap((row) => resolve(row, bases) ?? [])
    .filter((theme) => canSee(theme, scope.userId, owned, disabled))
    .toSorted((a, b) => rank(a) - rank(b));
}

/**
 * Preço agora: fora da temporada (no fuso do perfil), não está à venda; um derivado só está à venda
 * publicado e com o criador ativo.
 */
function currentPrice(
  theme: EffectiveTheme,
  now: Date,
  timeZone?: string,
  disabled?: Set<string>,
): number | null {
  if (theme.kind !== "official" && !onSale(theme, disabled ?? new Set())) return null;
  return inSeason(theme.season, now, timeZone) ? theme.listPrice : null;
}

/** Preço agora, consultando os criadores suspensos. */
export function priceNow(db: DbOrTx, theme: EffectiveTheme, now: Date, timeZone?: string) {
  return currentPrice(theme, now, timeZone, disabledUsers(db));
}

function creatorOf(db: DbOrTx, ownerId: string | null): ThemeCreator | null {
  if (!ownerId) return null;
  const row = db
    .select({ handle: user.handle, name: user.name })
    .from(user)
    .where(eq(user.id, ownerId))
    .get();
  return row?.handle ? { handle: row.handle, name: row.name } : null;
}

/**
 * Nome e descrição no idioma pedido. Num oficial, o texto do repo sai do catálogo; o que o admin
 * escreveu por cima fica como ele escreveu.
 */
export function themeTexts(
  theme: Pick<EffectiveTheme, "id" | "kind" | "name" | "description">,
  locale: Locale,
): { name: string; description: string } {
  if (theme.kind !== "official" || !isOfficialThemeId(theme.id)) {
    return { name: theme.name, description: theme.description };
  }
  const seed = officialThemes[theme.id];
  const text = officialThemeText(theme.id, locale);
  return {
    name: theme.name === seed.name ? text.name : theme.name,
    description: theme.description === seed.description ? text.description : theme.description,
  };
}

export function toSummary(
  ctx: ServiceContext,
  theme: EffectiveTheme,
  owned: Set<string>,
  disabled: Set<string> = disabledUsers(ctx.db),
): ThemeSummary {
  const { db, now, timeZone } = ctx;
  return {
    id: theme.id,
    kind: theme.kind,
    status: theme.status,
    baseId: theme.baseId,
    variantOf: theme.variantOf,
    ...themeTexts(theme, ctx.locale),
    category: theme.category,
    tier: theme.tier,
    mode: theme.mode,
    themeColor: theme.themeColor,
    swatch: theme.swatch,
    fontsHref: theme.fontsHref,
    season: theme.season,
    soundPack: theme.soundPack,
    customSounds: theme.sounds !== null,
    soundsVersion: theme.sounds && hashOf(JSON.stringify(theme.sounds)),
    listPrice: theme.listPrice,
    price: currentPrice(theme, now, timeZone, disabled),
    owned: owned.has(theme.id),
    mine: theme.ownerId !== null && theme.ownerId === ctx.userId,
    creator: creatorOf(db, theme.ownerId),
    version: theme.version,
  };
}

/** O catálogo do perfil: todos os temas que ele pode ver, com posse e preço de agora. */
export function listThemes(ctx: ServiceContext): ThemeSummary[] {
  const owned = ownedIds(ctx, "theme");
  const disabled = disabledUsers(ctx.db);
  return visibleThemes(ctx, owned).map((theme) => toSummary(ctx, theme, owned, disabled));
}

/** Todos os temas, de qualquer status (só o admin: moderação). */
export function listAllThemes(ctx: ServiceContext): ThemeSummary[] {
  const owned = ownedIds(ctx, "theme");
  const disabled = disabledUsers(ctx.db);
  const bases = officialBases(ctx.db);
  return ctx.db
    .select()
    .from(themes)
    .orderBy(asc(themes.createdAt), asc(themes.id))
    .all()
    .flatMap((row) => resolve(row, bases) ?? [])
    .toSorted((a, b) => rank(a) - rank(b))
    .map((theme) => toSummary(ctx, theme, owned, disabled));
}

/** O perfil pode usar o tema: ele existe, o perfil tem o tema e tem a base. */
export function canUseTheme(scope: UserScope, id: ThemeId): boolean {
  const theme = getTheme(scope.db, id);
  if (!theme) return false;
  const owned = ownedIds(scope, "theme");
  return owned.has(theme.id) && owned.has(theme.baseId);
}

/**
 * Um tema que o perfil pode ver (catálogo, ou em uso por alguém do grupo que ele visita, via
 * `alsoVisible`); undefined se não existe ou não é visível.
 */
export function getVisibleTheme(
  scope: UserScope,
  id: ThemeId,
  alsoVisible: (theme: EffectiveTheme) => boolean = () => false,
): EffectiveTheme | undefined {
  const theme = getTheme(scope.db, id);
  if (!theme) return undefined;
  const owned = ownedIds(scope, "theme");
  return canSee(theme, scope.userId, owned, disabledUsers(scope.db)) || alsoVisible(theme)
    ? theme
    : undefined;
}

/**
 * O tema de alguém do grupo, como quem visita o vê (posse e preço dele). Vale mesmo quando o
 * visitante não veria o tema no catálogo (um rascunho, um oculto): quem usa mostra.
 */
export function themeForVisitor(ctx: ServiceContext, id: ThemeId): GroupMemberTheme | null {
  const theme = getTheme(ctx.db, id);
  if (!theme) return null;
  const owned = ownedIds(ctx, "theme");
  const disabled = disabledUsers(ctx.db);
  const summary = toSummary(ctx, theme, owned, disabled);
  const inShop =
    canSee(theme, ctx.userId, owned, disabled) && (summary.price !== null || summary.owned);
  // Sem preço nem descrição: o perfil do grupo nunca leva preço (é a regra dos jogos também).
  return {
    theme: {
      id: summary.id,
      kind: summary.kind,
      baseId: summary.baseId,
      name: summary.name,
      mode: summary.mode,
      fontsHref: summary.fontsHref,
      themeColor: summary.themeColor,
      version: summary.version,
      soundPack: summary.soundPack,
      soundsVersion: summary.soundsVersion,
      creator: summary.creator,
      owned: summary.owned,
    },
    inShop,
  };
}

/** O CSS de cores de um tema que o perfil pode ver; undefined se não existe ou não é visível. */
export function getThemeCss(
  scope: UserScope,
  id: ThemeId,
  alsoVisible?: (theme: EffectiveTheme) => boolean,
): { css: string; version: string } | undefined {
  const theme = getVisibleTheme(scope, id, alsoVisible);
  return theme && { css: theme.css, version: theme.version };
}

// ---------------------------------------------------------------------------------------------
// Edição dos oficiais (só o admin; a rota confere)

function officialRow(db: DbOrTx, id: ThemeId): ThemeRow & { seed: OfficialThemeSeed } {
  const row = db.select().from(themes).where(eq(themes.id, id)).get();
  if (!row) throw new NotFoundError(msg("theme.notFound"));
  if (row.kind !== "official" || !row.seed) throw new ConflictError(msg("theme.notOfficial"));
  return row as ThemeRow & { seed: OfficialThemeSeed };
}

/** Destaques liberados do teste de contraste num tema (os do oficial que é a base). */
export function exemptionsFor(baseId: string): string[] {
  return [...(officialContrastExemptions[baseId] ?? [])];
}

/** Recusa cores ilegíveis, com os pares que falharam na mensagem. */
export function assertReadable(colors: ColorTokens, exempt: readonly string[]): void {
  const problems = contrastProblems(colors, exempt);
  if (problems.length === 0) return;
  const list = problems
    .slice(0, 5)
    .map((p) => `${p.pair} (${p.ratio}:1)`)
    .join(", ");
  throw new ValidationError(
    problems.length > 5
      ? msg("theme.lowContrastMore", { min: MIN_TEXT_CONTRAST, list, more: problems.length - 5 })
      : msg("theme.lowContrast", { min: MIN_TEXT_CONTRAST, list }),
  );
}

/** O editor de um oficial (admin): as cores com o padrão do repo e o que foi editado. */
export function getOfficialEditor(ctx: ServiceContext, id: ThemeId): ThemeEditor {
  const row = officialRow(ctx.db, id);
  const theme = resolveOfficial(row, row.seed);
  const overrides = row.data as OfficialThemeOverrides;
  const seedColors = row.seed.colors[theme.mode] ?? {};
  const owned = ownedIds(ctx, "theme");
  const { def } = row.seed;
  return {
    theme: toSummary(ctx, theme, owned),
    status: row.status,
    colors: colorFields(
      theme.colors[theme.mode] ?? {},
      officialFxLabels(row.id, ctx.locale),
      ctx.locale,
    ).map((field) => {
      const override = overrides.colors?.[field.token];
      const defaultValue = seedColors[field.token] ?? null;
      return Object.assign(field, {
        defaultValue,
        edited: override !== undefined,
        defaultChanged: override !== undefined && override.seedWas !== defaultValue,
      });
    }),
    defaults: {
      name: def.name,
      description: def.description,
      price: def.price,
      season: def.season ? [...def.season] : null,
    },
    contrastExempt: exemptionsFor(id),
    sounds: null,
  };
}

/**
 * O admin edita um oficial: grava só a diferença do repo (um valor igual ao do repo desfaz a
 * edição daquele campo). As cores precisam ser do tema e passar no contraste.
 */
export function updateOfficialTheme(
  ctx: ServiceContext,
  id: ThemeId,
  patch: OfficialThemePatch,
): ThemeEditor {
  ctx.db.transaction((tx) => {
    const row = officialRow(tx, id);
    const { def, colors: seedColors } = row.seed;
    const mode = def.modes[0]!;
    const seedTokens = seedColors[mode] ?? {};
    const next: OfficialThemeOverrides = structuredClone(row.data as OfficialThemeOverrides);

    const setField = <K extends "name" | "description" | "price" | "season">(
      key: K,
      value: OfficialThemeOverrides[K] | undefined,
      seedValue: unknown,
    ) => {
      if (value === undefined) return;
      if (JSON.stringify(value) === JSON.stringify(seedValue ?? null)) delete next[key];
      else next[key] = value;
    };
    setField("name", patch.name, def.name);
    setField("description", patch.description, def.description);
    setField("price", patch.price, def.price);
    setField("season", patch.season, def.season);

    if (patch.colors) {
      const colors = { ...next.colors };
      for (const [token, raw] of Object.entries(patch.colors)) {
        if (!(token in seedTokens)) {
          throw new ValidationError(msg("theme.notAColor", { token }));
        }
        const value = normalizeHex(raw);
        if (value === seedTokens[token]) delete colors[token];
        else colors[token] = { value, seedWas: seedTokens[token]! };
      }
      if (Object.keys(colors).length > 0) next.colors = colors;
      else delete next.colors;
    }

    const effective = resolveOfficial({ ...row, data: next as Record<string, unknown> }, row.seed);
    assertReadable(effective.colors[mode]!, exemptionsFor(id));

    tx.update(themes)
      .set({ data: next as Record<string, unknown> })
      .where(eq(themes.id, id))
      .run();
    logActivity(tx, ctx, "theme.update", { themeId: id, patch });
  });
  return getOfficialEditor(ctx, id);
}

/** "Restaurar padrão": o oficial volta a ser só o do repo. */
export function resetOfficialTheme(ctx: ServiceContext, id: ThemeId): ThemeEditor {
  ctx.db.transaction((tx) => {
    officialRow(tx, id);
    tx.update(themes).set({ data: {} }).where(eq(themes.id, id)).run();
    logActivity(tx, ctx, "theme.reset", { themeId: id });
  });
  return getOfficialEditor(ctx, id);
}
