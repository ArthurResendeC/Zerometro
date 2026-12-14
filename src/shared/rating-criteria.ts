import { z } from "zod";
import type { GameStatus } from "./domain";

// Critérios da avaliação guiada (textos, pesos e presets), usados por API, frontend e MCP.
// Base: miniPXI (experiência funcional × psicossocial), GameFlow (social) e os extras do
// Zerômetro (narrativa e parte técnica). Escala de 1 a 7 em cada critério, como o PXI.

export const criterionIds = [
  "controls",
  "goals",
  "feedback",
  "challenge",
  "audiovisual",
  "technical",
  "mastery",
  "curiosity",
  "immersion",
  "autonomy",
  "meaning",
  "narrative",
  "social",
] as const;
export const criterionIdSchema = z.enum(criterionIds);
export type CriterionId = z.infer<typeof criterionIdSchema>;

export const criterionGroups = ["functional", "psychosocial"] as const;
type CriterionGroup = (typeof criterionGroups)[number];

/** Escala de cada critério: 1 a 7. */
export const SCORE_MIN = 1;
export const SCORE_MAX = 7;

/**
 * Os textos de cada critério (rótulo, pergunta, 1 e 7, "por que importa" e exemplo) estão nos
 * catálogos `criteria` do shared (`src/shared/i18n/locales/*\/criteria.ts`), no idioma da conta.
 */
export interface Criterion {
  id: CriterionId;
  group: CriterionGroup;
  /** Peso padrão (a soma sem `social` é 100). */
  weight: number;
  /** Começa como "Não se aplica" (o usuário ativa quando faz sentido). */
  optional?: boolean;
}

export const ratingCriteria: readonly Criterion[] = [
  {
    id: "controls",
    group: "functional",
    weight: 8,
  },
  {
    id: "goals",
    group: "functional",
    weight: 5,
  },
  {
    id: "feedback",
    group: "functional",
    weight: 5,
  },
  {
    id: "challenge",
    group: "functional",
    weight: 8,
  },
  {
    id: "audiovisual",
    group: "functional",
    weight: 8,
  },
  {
    id: "technical",
    group: "functional",
    weight: 6,
  },
  {
    id: "mastery",
    group: "psychosocial",
    weight: 8,
  },
  {
    id: "curiosity",
    group: "psychosocial",
    weight: 10,
  },
  {
    id: "immersion",
    group: "psychosocial",
    weight: 12,
  },
  {
    id: "autonomy",
    group: "psychosocial",
    weight: 8,
  },
  {
    id: "meaning",
    group: "psychosocial",
    weight: 10,
  },
  {
    id: "narrative",
    group: "psychosocial",
    weight: 12,
  },
  {
    id: "social",
    group: "psychosocial",
    weight: 8,
    optional: true,
  },
];

export type CriterionWeights = Record<CriterionId, number>;

/** Os pesos padrão do método. */
export const DEFAULT_WEIGHTS = Object.fromEntries(
  ratingCriteria.map((c) => [c.id, c.weight]),
) as CriterionWeights;

// ---------------------------------------------------------------------------
// Presets por tipo de jogo (multiplicadores sobre os pesos base)

/** `custom` = o usuário mexeu nos pesos da avaliação. */
export const ratingPresets = [
  "default",
  "rpg",
  "platformer",
  "racing_sports",
  "multiplayer",
  "custom",
] as const;
export const ratingPresetSchema = z.enum(ratingPresets);
export type RatingPreset = z.infer<typeof ratingPresetSchema>;

interface PresetDef {
  label: string;
  description: string;
  multipliers: Partial<Record<CriterionId, number>>;
  /** Critérios que começam como "Não se aplica" (além dos opcionais). */
  notApplicable?: CriterionId[];
  /** Critérios opcionais que começam ativos. */
  active?: CriterionId[];
}

export const presetDefs: Record<RatingPreset, PresetDef> = {
  default: { label: "Padrão", description: "Os pesos do método, sem ajustes", multipliers: {} },
  rpg: {
    label: "RPG / aventura narrativa",
    description: "Mais peso para narrativa, significado e imersão",
    multipliers: { narrative: 1.5, meaning: 1.3, immersion: 1.2 },
  },
  platformer: {
    label: "Plataforma / ação",
    description: "Mais peso para controles e desafio; menos para a história",
    multipliers: { controls: 1.5, challenge: 1.3, narrative: 0.5 },
  },
  racing_sports: {
    label: "Corrida / esporte",
    description: "Mais peso para controles e feedback; narrativa começa fora",
    multipliers: { controls: 1.5, feedback: 1.2 },
    notApplicable: ["narrative"],
  },
  multiplayer: {
    label: "Multiplayer / live service",
    description: "Social ativo; mais peso para domínio e autonomia",
    multipliers: { mastery: 1.3, autonomy: 1.2, narrative: 0.5 },
    active: ["social"],
  },
  custom: { label: "Personalizado", description: "Pesos ajustados à mão", multipliers: {} },
};

/** Arredonda pesos a 1 casa (os multiplicadores geram 15.6, 9.6…). */
const roundWeight = (w: number) => Math.round(w * 10) / 10;

/** Pesos de um preset sobre os pesos base (os padrão ou os personalizados do usuário). */
export function presetWeights(
  preset: RatingPreset,
  base: CriterionWeights = DEFAULT_WEIGHTS,
): CriterionWeights {
  const { multipliers } = presetDefs[preset];
  return Object.fromEntries(
    criterionIds.map((id) => [id, roundWeight(base[id] * (multipliers[id] ?? 1))]),
  ) as CriterionWeights;
}

/** Critérios que começam como "Não se aplica" num preset. */
export function presetNotApplicable(preset: RatingPreset): CriterionId[] {
  const { notApplicable = [], active = [] } = presetDefs[preset];
  const optional = ratingCriteria.filter((c) => c.optional && !active.includes(c.id));
  return [...new Set([...optional.map((c) => c.id), ...notApplicable])];
}

// Gêneros e modos do IGDB (nomes originais, em inglês, como o banco guarda).
const RPG_GENRES = new Set(["Role-playing (RPG)", "Adventure", "Visual Novel", "Point-and-click"]);
const ACTION_GENRES = new Set([
  "Platform",
  "Fighting",
  "Shooter",
  "Hack and slash/Beat 'em up",
  "Arcade",
]);
const RACING_GENRES = new Set(["Racing", "Sport"]);
const MULTIPLAYER_GENRES = new Set(["MOBA"]);
const MULTIPLAYER_MODES = new Set(["Massively Multiplayer Online (MMO)", "Battle Royale"]);

/**
 * Preset sugerido pelos gêneros e modos do IGDB (e pelo status "sem fim"). A ordem decide os
 * empates: multiplayer > corrida/esporte > RPG > ação (um RPG de ação fica em RPG).
 */
export function suggestPreset(game: {
  genres: readonly string[];
  gameModes: readonly string[];
  status?: GameStatus | null;
}): Exclude<RatingPreset, "custom"> {
  const hasGenre = (set: Set<string>) => game.genres.some((g) => set.has(g));
  if (
    game.status === "endless" ||
    hasGenre(MULTIPLAYER_GENRES) ||
    game.gameModes.some((m) => MULTIPLAYER_MODES.has(m))
  )
    return "multiplayer";
  if (hasGenre(RACING_GENRES)) return "racing_sports";
  if (hasGenre(RPG_GENRES)) return "rpg";
  if (hasGenre(ACTION_GENRES)) return "platformer";
  return "default";
}
