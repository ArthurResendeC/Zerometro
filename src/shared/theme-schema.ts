import { type Message, msg } from "./i18n";
import { vmsg } from "./i18n/validation";
import { z } from "zod";
import { THEME_PRICE } from "./economy";
import { soundPackSchema } from "./sounds";
import { HEX_COLOR, isColorTokenName } from "./theme-css";
import { themeIdSchema } from "./themes";

// Validação do que chega para criar ou editar um tema (API e MCP). Só dados: cores em hex sobre
// tokens conhecidos, textos com tamanho limitado e números em faixas. O CSS sai daqui montado
// pelo servidor (src/shared/theme-css.ts), nunca do que o usuário escreveu.

export const THEME_NAME_MAX = 30;
export const THEME_DESCRIPTION_MAX = 140;
/** Teto do preço que o admin pode dar a um oficial (os dos perfis têm a faixa da economia). */
export const OFFICIAL_PRICE_MAX = 5000;

export const colorValueSchema = z.string().regex(HEX_COLOR, vmsg("theme.hexColor"));

/** Cores de um tema: token (--background, --fx-glow…) → #hex. */
export const colorTokensSchema = z
  .record(z.string().refine(isColorTokenName, vmsg("theme.unknownToken")), colorValueSchema)
  .refine((tokens) => Object.keys(tokens).length <= 120, vmsg("theme.tooMany"));

export const themeNameSchema = z
  .string()
  .trim()
  .min(2, vmsg("theme.nameMin"))
  .max(THEME_NAME_MAX, vmsg("theme.nameMax", { max: THEME_NAME_MAX }))
  .refine((name) => !/[\p{Cc}<>]/u.test(name), vmsg("theme.nameChars"));

export const themeDescriptionSchema = z
  .string()
  .trim()
  .max(THEME_DESCRIPTION_MAX, vmsg("theme.descMax", { max: THEME_DESCRIPTION_MAX }))
  .refine((text) => !/[\p{Cc}<>]/u.test(text), vmsg("theme.descChars"));

const seasonSchema = z
  .array(z.number().int().min(1).max(12))
  .max(12)
  .refine((months) => new Set(months).size === months.length, vmsg("theme.monthRepeated"));

/**
 * Edição de um oficial pelo admin. Só o que vier muda; um valor igual ao do repo desfaz a edição
 * daquele campo (o tema volta a seguir o repo nele). "Restaurar padrão" desfaz tudo.
 */
export const officialThemePatchSchema = z
  .object({
    name: themeNameSchema,
    description: themeDescriptionSchema,
    /** null = não está à venda. */
    price: z.number().int().min(0).max(OFFICIAL_PRICE_MAX).nullable(),
    /** null = o ano todo. */
    season: seasonSchema.nullable(),
    colors: colorTokensSchema,
  })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, vmsg("common.nothingToUpdate"));
export type OfficialThemePatch = z.infer<typeof officialThemePatchSchema>;

/** As cores do modo "sementes" (src/shared/theme-derive.ts deriva o resto a partir delas). */
export const seedNames = ["background", "card", "foreground", "primary", "border"] as const;
export type SeedName = (typeof seedNames)[number];

export const themeSeedsSchema = z
  .object(
    Object.fromEntries(seedNames.map((name) => [name, colorValueSchema])) as Record<
      SeedName,
      typeof colorValueSchema
    >,
  )
  .partial()
  .strict();
export type ThemeSeeds = z.infer<typeof themeSeedsSchema>;

/** Criar um tema derivado (perfil ou admin): a base, os textos, o preço e as cores. */
export const createThemeSchema = z.object({
  baseId: themeIdSchema,
  name: themeNameSchema,
  description: themeDescriptionSchema.default(""),
  /** Preço de venda; os dos perfis ficam na faixa da economia. */
  price: z.number().int().min(0).max(OFFICIAL_PRICE_MAX).nullable().default(null),
  /** Poucas cores (fundo, cards, texto, principal, bordas): o resto sai da base. */
  seeds: themeSeedsSchema.optional(),
  /** Cores que mudam em relação à base, token a token (aplicadas depois das sementes). */
  colors: colorTokensSchema.default({}),
  /** Sons próprios; sem eles (ou null), os da base. */
  sounds: soundPackSchema.nullable().default(null),
});
export type CreateThemeInput = z.input<typeof createThemeSchema>;

/** Editar um rascunho (ou, o admin, um tema publicado). */
export const updateThemeSchema = z
  .object({
    name: themeNameSchema,
    description: themeDescriptionSchema,
    price: z.number().int().min(0).max(OFFICIAL_PRICE_MAX).nullable(),
    /** Recalcula as cores a partir da base com estas sementes (antes de `colors`). */
    seeds: themeSeedsSchema,
    colors: colorTokensSchema,
    sounds: soundPackSchema.nullable(),
  })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, vmsg("common.nothingToUpdate"));
export type UpdateThemeInput = z.infer<typeof updateThemeSchema>;

/** O preço de um tema de perfil fica na faixa da economia. */
export function userThemePriceProblem(price: number | null): Message | null {
  if (price === null) return msg("theme.setPriceToPublish");
  if (price < THEME_PRICE.min || price > THEME_PRICE.max) {
    return msg("theme.priceRange", { min: THEME_PRICE.min, max: THEME_PRICE.max });
  }
  return null;
}
