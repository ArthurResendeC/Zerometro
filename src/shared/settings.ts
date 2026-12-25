import { vmsg } from "./i18n/validation";
import { z } from "zod";
import { groupSectionsSchema } from "./group-sections";
import { soundPackIds } from "./items";
import { locales } from "./i18n";
import { BLEND_WEIGHT, ratingModeSchema, ratingWeightsSchema } from "./ratings";
import { DEFAULT_THEME, themeIdSchema } from "./themes";

// Preferências do usuário (guardadas no `kv`), compartilhadas por API, frontend e MCP. O que vale
// para todos (o mínimo da ofensiva) fica nos ajustes da instância (`instance-settings.ts`).

/** A partir de quanto tempo o timer pergunta "jogou tudo isso mesmo?": de 1h a 24h. */
export const LONG_SESSION_MINUTES = { min: 60, max: 24 * 60, default: 6 * 60 } as const;

export const settingsSchema = z.object({
  longSessionMinutes: z
    .number()
    .int()
    .min(LONG_SESSION_MINUTES.min, vmsg("settings.longSessionMin"))
    .max(LONG_SESSION_MINUTES.max, vmsg("settings.longSessionMax")),
  /** Como sai a nota final das avaliações. */
  ratingMode: ratingModeSchema,
  /** Peso da nota calculada na mistura com a de coração. */
  ratingBlendWeight: z
    .number()
    .min(BLEND_WEIGHT.min, vmsg("settings.blendMin"))
    .max(BLEND_WEIGHT.max, vmsg("settings.blendMax")),
  /** Pesos padrão personalizados (null = os do método). */
  ratingCustomWeights: ratingWeightsSchema.nullable(),
  /** Aparecer no ranking do grupo e deixar os amigos verem o perfil (padrão: sim). */
  shareWithGroup: z.boolean(),
  /** O que os amigos veem no /friend (só as seções fora do padrão; veja `isSectionShared`). */
  groupSections: groupSectionsSchema,
  /** Tema da interface: um que o usuário tenha (e a base dele); o servidor confere no banco. */
  themeId: themeIdSchema,
  /** Pacote de sons; null = o do tema. */
  soundPackId: z.enum(soundPackIds).nullable(),
  /**
   * Animações fluidas (troca de tela com morph, modais com zoom) também nos temas clássicos, que
   * por padrão mudam de tela de uma vez. Nos temas modernos já vem ligado.
   */
  fluidMotion: z.boolean(),
  /** Os efeitos interativos do tema (a neve que acumula no Noite Feliz). Padrão: ligados. */
  themeEffects: z.boolean(),
  /** Ver o /friend de cada um no tema que a pessoa usa (padrão: sim). */
  showFriendThemes: z.boolean(),
  /** Na biblioteca, "Todos" deixa de fora os arquivados (eles seguem na aba deles). */
  libraryHideArchived: z.boolean(),
  /** Selo da conta (Steam, PSN) ou da plataforma em cada jogo da biblioteca. */
  libraryPlatformBadges: z.boolean(),
  /** Idioma do site; null = o padrão (o português, enquanto o site não está todo traduzido). */
  locale: z.enum(locales).nullable(),
});
export type Settings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  longSessionMinutes: LONG_SESSION_MINUTES.default,
  ratingMode: "blend",
  ratingBlendWeight: BLEND_WEIGHT.default,
  ratingCustomWeights: null,
  shareWithGroup: true,
  groupSections: {},
  themeId: DEFAULT_THEME,
  soundPackId: null,
  fluidMotion: false,
  themeEffects: true,
  showFriendThemes: true,
  libraryHideArchived: true,
  libraryPlatformBadges: false,
  locale: null,
};

export const updateSettingsSchema = settingsSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, vmsg("common.nothingToUpdate"));
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
