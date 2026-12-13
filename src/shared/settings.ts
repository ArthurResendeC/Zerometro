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
    .min(LONG_SESSION_MINUTES.min, "O aviso de sessão longa começa em pelo menos 1h")
    .max(LONG_SESSION_MINUTES.max, "O aviso de sessão longa vai até 24h"),
  /** Como sai a nota final das avaliações. */
  ratingMode: ratingModeSchema,
  /** Peso da nota calculada na mistura com a de coração. */
  ratingBlendWeight: z
    .number()
    .min(BLEND_WEIGHT.min, "A calculada pesa pelo menos 10% na mistura")
    .max(BLEND_WEIGHT.max, "A calculada pesa no máximo 90% na mistura"),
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
  showFriendThemes: true,
  libraryHideArchived: true,
  libraryPlatformBadges: false,
  locale: null,
};

export const updateSettingsSchema = settingsSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, "Nada para atualizar");
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
