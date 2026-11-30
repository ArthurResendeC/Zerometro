import type { GamerPersonality } from "./personality";
import type { CriterionAverage } from "./ratings";
import { z } from "zod";

// Perfil de gamer: o "meu gosto" calculado a partir da biblioteca (devs, franquias, gêneros…). Tipos e ordenação usados pela API, pela página /perfil e pelo MCP.

export const profileSorts = ["minutes", "finished", "rating"] as const;
export const profileSortSchema = z.enum(profileSorts);
export type ProfileSort = z.infer<typeof profileSortSchema>;

export const profileSortLabels: Record<ProfileSort, string> = {
  minutes: "Horas jogadas",
  finished: "Zerados",
  rating: "Nota média",
};

/** Na ordem por nota, só entra quem tem pelo menos isto de jogos com nota (1 jogo só não vale). */
export const MIN_RATED_GAMES = 2;

/**
 * No "onde seus jogos se destacam", só entra o critério avaliado em pelo menos isto de jogos: um
 * opcional (como Social/coop) com nota em um jogo só chegava ao topo com a nota daquele jogo.
 */
export const MIN_CRITERION_GAMES = 3;

/** Critérios mostrados como destaque. */
export const CRITERIA_HIGHLIGHTS = 3;

/** Jogos mostrados em cada linha (capas), os mais jogados primeiro. */
export const PROFILE_ROW_GAMES = 6;

export interface ProfileGameRef {
  gameId: number;
  igdbId: number;
  name: string;
  coverImageId: string | null;
}

export interface ProfileRow {
  /** Identidade estável da linha (id do IGDB da empresa/franquia, ou o próprio nome). */
  key: string;
  name: string;
  /** Total jogado nos jogos da linha (o mesmo total da biblioteca, com o tempo de antes). */
  minutes: number;
  games: number;
  /** Jogos zerados (com conclusão ou no status Zerado). */
  finished: number;
  /** Média das minhas notas (1–10), com 1 casa; null sem nenhum jogo com nota. */
  avgRating: number | null;
  ratedGames: number;
  /** Os jogos da linha, os mais jogados primeiro (até `PROFILE_ROW_GAMES`). */
  topGames: ProfileGameRef[];
}

export interface GamerProfile {
  /** Jogos que entram no perfil: com tempo jogado ou alguma conclusão. */
  gamesCounted: number;
  totalMinutes: number;
  /**
   * Só quem desenvolveu: as publishers ficam de fora (um jogo tem várias, inclusive regionais, e
   * aparecia repetido no ranking).
   */
  developers: ProfileRow[];
  /** `franchises` do IGDB (as `collections`, séries, ficam de fora: repetiam as franquias). */
  franchises: ProfileRow[];
  /** Nomes do IGDB em inglês (a tela traduz com `genreLabel`). Temas e perspectiva ficam de fora. */
  genres: ProfileRow[];
  gameModes: ProfileRow[];
  /** Pela plataforma em que joguei (`platformPlayed`). */
  platforms: ProfileRow[];
  /**
   * Média de cada critério da avaliação guiada, maior primeiro (todos, mesmo com poucos jogos; a
   * tela filtra com `criteriaHighlights`).
   */
  criteria: CriterionAverage[];
  /** A personalidade de gamer (o arquétipo que mais combina e os traços). */
  personality: GamerPersonality;
}

export const profileSections = [
  "developers",
  "franchises",
  "genres",
  "gameModes",
  "platforms",
] as const satisfies readonly (keyof GamerProfile)[];
export type ProfileSection = (typeof profileSections)[number];

/**
 * Ordena um ranking: por horas (só quem tem tempo), por zerados (só quem zerou algum) ou por
 * nota média (só quem tem `MIN_RATED_GAMES` jogos com nota). Empate: mais horas, depois o nome.
 */
export function sortProfileRows(rows: readonly ProfileRow[], by: ProfileSort): ProfileRow[] {
  const tiebreak = (a: ProfileRow, b: ProfileRow) =>
    b.minutes - a.minutes || b.games - a.games || a.name.localeCompare(b.name);
  switch (by) {
    case "minutes":
      return rows.filter((r) => r.minutes > 0).toSorted(tiebreak);
    case "finished":
      return rows
        .filter((r) => r.finished > 0)
        .toSorted((a, b) => b.finished - a.finished || tiebreak(a, b));
    case "rating":
      return rows
        .filter((r) => r.ratedGames >= MIN_RATED_GAMES && r.avgRating !== null)
        .toSorted((a, b) => b.avgRating! - a.avgRating! || tiebreak(a, b));
  }
}

/**
 * Os critérios de maior média e o de menor (o ponto fraco mais comum), só entre os avaliados em
 * `MIN_CRITERION_GAMES` jogos. A média diz onde os jogos jogados foram bem, não o quanto a pessoa
 * valoriza o critério. `criteria` já vem ordenado, maior média primeiro.
 */
export function criteriaHighlights(criteria: readonly CriterionAverage[]): {
  top: CriterionAverage[];
  weakest: CriterionAverage | null;
} {
  const enough = criteria.filter((c) => c.count >= MIN_CRITERION_GAMES);
  return {
    top: enough.slice(0, CRITERIA_HIGHLIGHTS),
    // Só aparece se não estiver entre os de cima.
    weakest: enough.length > CRITERIA_HIGHLIGHTS ? enough.at(-1)! : null,
  };
}
