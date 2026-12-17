import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";
import { vmsg } from "./i18n/validation";
import { z } from "zod";
import {
  type CriterionId,
  criterionIds,
  criterionIdSchema,
  type CriterionWeights,
  type RatingPreset,
  ratingPresetSchema,
  SCORE_MAX,
  SCORE_MIN,
} from "./rating-criteria";

// Contrato e cálculo das avaliações, compartilhados por API, frontend (preview ao vivo) e MCP.

/** Como a nota final sai: só a ponderada, só a de coração ou a mistura das duas. */
export const ratingModes = ["weighted", "gut", "blend"] as const;
export const ratingModeSchema = z.enum(ratingModes);
export type RatingMode = z.infer<typeof ratingModeSchema>;

/** O nome de cada forma de nota final, no idioma pedido (sem idioma, português). */
export const ratingModeLabel = (mode: RatingMode, locale: Locale = DEFAULT_LOCALE) =>
  sharedText("ratings", locale)(`mode.${mode}`);

/** Abaixo disso de critérios aplicáveis, não há nota ponderada (a final usa a de coração). */
export const MIN_APPLICABLE_CRITERIA = 6;

/** A partir dessa diferença entre ponderada e coração, o resumo sugere revisar. */
export const DIVERGENCE_THRESHOLD = 2;

/** Peso da ponderada na mistura (o resto é a de coração): de 0,1 a 0,9. */
export const BLEND_WEIGHT = { min: 0.1, max: 0.9, step: 0.05, default: 0.7 } as const;

const MAX_CRITERION_WEIGHT = 50;

/** Nota de um critério (1–7, inteira); null = "Não se aplica". */
const criterionScoreSchema = z
  .number()
  .int(vmsg("rating.integer"))
  .min(SCORE_MIN, vmsg("rating.criterionRange", { min: SCORE_MIN, max: SCORE_MAX }))
  .max(SCORE_MAX, vmsg("rating.criterionRange", { min: SCORE_MIN, max: SCORE_MAX }))
  .nullable();

/** Notas por critério; critério ausente ou null = "Não se aplica". */
export const ratingScoresSchema = z.partialRecord(criterionIdSchema, criterionScoreSchema);
export type RatingScores = z.infer<typeof ratingScoresSchema>;

export const criterionWeightSchema = z
  .number()
  .min(0, vmsg("rating.weightNegative"))
  .max(MAX_CRITERION_WEIGHT, vmsg("rating.weightMax", { max: MAX_CRITERION_WEIGHT }));

/** Pesos completos (um por critério), como ficam no snapshot da avaliação e nos ajustes. */
export const ratingWeightsSchema = z.object(
  Object.fromEntries(criterionIds.map((id) => [id, criterionWeightSchema])) as Record<
    CriterionId,
    typeof criterionWeightSchema
  >,
);

/** Nota de coração: 0 a 10 em passos de 0,5. */
export const enjoymentSchema = z
  .number()
  .min(0, vmsg("rating.heartRange"))
  .max(10, vmsg("rating.heartRange"))
  .refine((n) => Number.isInteger(n * 2), vmsg("rating.heartStep"));

export const criterionNotesSchema = z.partialRecord(
  criterionIdSchema,
  z.string().trim().max(500, vmsg("rating.commentMax")),
);
export type CriterionNotes = z.infer<typeof criterionNotesSchema>;

export const ratingReviewSchema = z.string().trim().max(5000, vmsg("rating.reviewMax"));

export const ratingInputSchema = z.object({
  scores: ratingScoresSchema.default({}),
  enjoyment: enjoymentSchema,
  /** Sem pesos, valem os do preset (sobre os padrão do usuário). */
  weights: ratingWeightsSchema.optional(),
  preset: ratingPresetSchema.default("default"),
  /** Sem modo, vale o dos ajustes. */
  mode: ratingModeSchema.optional(),
  criterionNotes: criterionNotesSchema.nullish(),
  review: ratingReviewSchema.nullish(),
  /** Playthrough avaliado (uma conclusão do jogo). */
  completionId: z.number().int().positive().nullish(),
});
export type RatingInput = z.input<typeof ratingInputSchema>;
export type ParsedRatingInput = z.output<typeof ratingInputSchema>;

export const updateRatingSchema = z
  .object({
    scores: ratingScoresSchema,
    enjoyment: enjoymentSchema,
    weights: ratingWeightsSchema,
    preset: ratingPresetSchema,
    mode: ratingModeSchema,
    criterionNotes: criterionNotesSchema.nullable(),
    review: ratingReviewSchema.nullable(),
    completionId: z.number().int().positive().nullable(),
  })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, vmsg("common.nothingToUpdate"));
export type UpdateRatingInput = z.infer<typeof updateRatingSchema>;

export const ratingIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const ratingTemplateQuerySchema = z.object({
  gameId: z.coerce.number().int().positive().optional(),
});

// ---------------------------------------------------------------------------
// Cálculo

/** 1–7 → 0–10. */
export const toTenScale = (score: number) => ((score - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * 10;

export interface ComputeRatingInput {
  scores: RatingScores;
  weights: CriterionWeights;
  enjoyment: number;
  mode: RatingMode;
  /** Peso da ponderada no modo "blend". */
  blendWeight: number;
}

export interface ComputedRating {
  /** 0–10, sem arredondar; null com menos de `MIN_APPLICABLE_CRITERIA` critérios. */
  weighted: number | null;
  gut: number;
  final: number;
  /** O modo que de fato gerou a final ("gut" quando não há ponderada). */
  effectiveMode: RatingMode;
  applicableCount: number;
  /** Ponderada e coração muito diferentes (≥ `DIVERGENCE_THRESHOLD`). */
  divergent: boolean;
}

/** Critérios com nota (os "Não se aplica" saem do cálculo e os pesos se renormalizam). */
export function applicableCriteria(scores: RatingScores): CriterionId[] {
  return criterionIds.filter((id) => typeof scores[id] === "number");
}

/** Aplica a fórmula da avaliação. Pura: roda igual no preview do client e no servidor. */
export function computeRating({
  scores,
  weights,
  enjoyment,
  mode,
  blendWeight,
}: ComputeRatingInput): ComputedRating {
  const applicable = applicableCriteria(scores);
  let weighted: number | null = null;
  if (applicable.length >= MIN_APPLICABLE_CRITERIA) {
    const totalWeight = applicable.reduce((sum, id) => sum + weights[id], 0);
    if (totalWeight > 0) {
      weighted =
        applicable.reduce((sum, id) => sum + weights[id] * toTenScale(scores[id]!), 0) /
        totalWeight;
    }
  }

  const effectiveMode: RatingMode = weighted === null ? "gut" : mode;
  const final =
    weighted === null || effectiveMode === "gut"
      ? enjoyment
      : effectiveMode === "weighted"
        ? weighted
        : blendWeight * weighted + (1 - blendWeight) * enjoyment;

  return {
    weighted,
    gut: enjoyment,
    final,
    effectiveMode,
    applicableCount: applicable.length,
    divergent: weighted !== null && Math.abs(weighted - enjoyment) >= DIVERGENCE_THRESHOLD,
  };
}

/** Casas decimais de uma nota em todo o app: na tela, nas imagens, nas médias e no MCP. */
export const SCORE_DECIMALS = 1;

/** Uma nota (ou média de notas) arredondada para `SCORE_DECIMALS` casas, para guardar ou devolver. */
export function roundScore(score: number): number {
  const factor = 10 ** SCORE_DECIMALS;
  return Math.round(score * factor) / factor;
}

/**
 * Nota para exibir, com `SCORE_DECIMALS` casas fixas e o separador do idioma ("8,5", "8,0"). Toda
 * nota que aparece para alguém passa por aqui.
 */
export function formatScore(score: number, locale: Locale = DEFAULT_LOCALE): string {
  return roundScore(score).toLocaleString(locale === "en" ? "en-US" : "pt-BR", {
    minimumFractionDigits: SCORE_DECIMALS,
    maximumFractionDigits: SCORE_DECIMALS,
  });
}

/** O aviso de que a nota de coração e a calculada divergem (sem idioma, português). */
export const divergenceMessage = (locale: Locale = DEFAULT_LOCALE) =>
  sharedText("ratings", locale)("divergence");

// ---------------------------------------------------------------------------
// Respostas da API

export interface RatingItem {
  id: number;
  gameId: number;
  completionId: number | null;
  scores: RatingScores;
  criterionNotes: CriterionNotes | null;
  /** Snapshot dos pesos usados (a nota não muda se os pesos padrão mudarem depois). */
  weights: CriterionWeights;
  preset: RatingPreset;
  enjoyment: number;
  weighted: number | null;
  final: number;
  mode: RatingMode;
  review: string | null;
  divergent: boolean;
  applicableCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Uma nota dada antes no mesmo critério, para calibrar ("Expedition 33: 6"). */
export interface CalibrationEntry {
  gameId: number;
  igdbId: number;
  name: string;
  score: number;
}

export interface RatingTemplate {
  /** Pesos base (os padrão do método ou os personalizados do usuário). */
  baseWeights: CriterionWeights;
  customWeights: boolean;
  /** Preset sugerido pelos gêneros do jogo (default sem jogo). */
  suggestedPreset: Exclude<RatingPreset, "custom">;
  mode: RatingMode;
  blendWeight: number;
  /** Últimas notas por critério em outros jogos (as mais recentes primeiro). */
  calibration: Record<CriterionId, CalibrationEntry[]>;
  /** Última avaliação do jogo (para reavaliar a partir dela). */
  latest: RatingItem | null;
}

/** Média de um critério na biblioteca, com os extremos (Perfil de gamer). */
export interface CriterionAverage {
  criterion: CriterionId;
  /** 1–7. */
  average: number;
  count: number;
  /** Soma dos pesos usados, normalizada: o quanto o usuário valoriza o critério. */
  averageWeight: number;
  best: CalibrationEntry | null;
  worst: CalibrationEntry | null;
}
