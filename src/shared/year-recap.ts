import { z } from "zod";
import { recapImageFormats } from "./recap";
import { themeIdSchema } from "./themes";
import type { GenreStat, FinishedGame, Records, TopGame } from "./stats";
import type { RecapAchievement, RecapGame, RecapProfile, ReturningGame } from "./recap";
import type { YearSlide } from "./year-recap-text";

// Retrospectiva do ano: os números do ano inteiro, um quiz para a pessoa tentar adivinhar os
// próprios números e a eleição do jogo do ano (um mata-mata entre os mais jogados e os zerados).

/** O ano corrente abre a retrospectiva neste dia (MM-DD); os anteriores ficam sempre abertos. */
const YEAR_RECAP_OPENS_ON = "12-01";
/** No máximo tantos candidatos no mata-mata (uma chave de 8). */
export const YEAR_CANDIDATES_MAX = 8;
/** Os mais jogados que entram sempre na disputa, antes dos zerados. */
export const YEAR_CANDIDATES_TOP_PLAYED = 3;
/** Os mais jogados que podem entrar (os outros candidatos são os zerados no ano). */
export const YEAR_CANDIDATES_PLAYED_POOL = 5;

const yearSchema = z.coerce.number().int().min(1970).max(2100);

export const yearRecapQuerySchema = z.object({
  /** Sem ano, o mais recente aberto (o atual a partir de dezembro; antes disso, o passado). */
  year: yearSchema.optional(),
});

export const yearAwardInputSchema = z.object({
  year: yearSchema,
  gameId: z.number().int().positive(),
});
export type YearAwardInput = z.infer<typeof yearAwardInputSchema>;

export const yearAwardQuerySchema = z.object({ year: yearSchema });

/** O ano corrente já abriu a retrospectiva? (`today` em YYYY-MM-DD.) */
export function currentYearOpen(today: string): boolean {
  return today.slice(5) >= YEAR_RECAP_OPENS_ON;
}

/** O ano mais recente com a retrospectiva aberta. */
export function latestRecapYear(today: string): number {
  const year = Number(today.slice(0, 4));
  return currentYearOpen(today) ? year : year - 1;
}

// ---------------------------------------------------------------------------
// Sorteio determinístico: a mesma retrospectiva traz sempre as mesmas opções no quiz e as mesmas
// piadas, na tela e na imagem.

/** Semente estável de um texto (FNV-1a, 32 bits). */
export function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Gerador pseudoaleatório (mulberry32): números em [0, 1). */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Um item de `list`, sorteado pela semente mais um sal (para cada lugar sortear o seu). */
export function pick<T>(list: readonly T[], seed: number, salt: string): T {
  return list[Math.floor(seededRandom(seed ^ seedOf(salt))() * list.length)]!;
}

// ---------------------------------------------------------------------------
// Quiz

/** As perguntas, na ordem em que aparecem (cada uma só entra com dados para ela). */
const yearQuizIds = ["hours", "topGame", "month", "finished", "weekday"] as const;
export type YearQuizId = (typeof yearQuizIds)[number];

/** Uma faixa de horas: [min, max). */
export interface HoursRange {
  min: number;
  max: number;
}

/** Cada pergunta traz 4 opções e o índice da certa (é o próprio ano da pessoa, nada a esconder). */
export type YearQuizQuestion =
  | { id: "hours"; options: HoursRange[]; answer: number }
  | { id: "topGame"; options: TopGame[]; answer: number }
  /** Meses de 1 a 12. */
  | { id: "month"; options: number[]; answer: number }
  | { id: "finished"; options: number[]; answer: number }
  /** 0 = segunda … 6 = domingo. */
  | { id: "weekday"; options: number[]; answer: number };

// ---------------------------------------------------------------------------
// Jogo do ano

export interface YearCandidate extends TopGame {
  /** Zerou no ano. */
  finished: boolean;
  /** A nota atual do jogo (0–10). */
  rating: number | null;
}

export interface YearAward {
  year: number;
  gameId: number;
  igdbId: number;
  name: string;
  coverImageId: string | null;
}

// ---------------------------------------------------------------------------
// A retrospectiva

export interface YearRecap {
  year: number;
  from: string;
  to: string;
  today: string;
  /** O ano ainda não acabou: os números são parciais. */
  inProgress: boolean;
  /** Anos com a retrospectiva aberta e algo para mostrar, do mais recente ao mais antigo. */
  years: number[];
  /** Semente do sorteio (piadas e opções do quiz). */
  seed: number;

  totalMinutes: number;
  /** Total do ano anterior, para comparar. */
  previousMinutes: number;
  sessions: number;
  playedDays: number;
  /** Dias do ano (365 ou 366). */
  daysInYear: number;
  longestRun: number;
  /** Os 12 meses, com os minutos de cada um. */
  months: { month: number; minutes: number }[];
  bestMonth: { month: number; minutes: number } | null;
  /** O dia da semana com mais minutos (0 = segunda). */
  favoriteWeekday: { weekday: number; minutes: number } | null;

  gamesPlayed: number;
  /** Os 10 mais jogados. */
  topGames: RecapGame[];
  topGenres: GenreStat[];
  /** Onde jogou: a plataforma da sessão ou, sem ela, a do jogo na biblioteca. */
  platforms: { platform: string; minutes: number }[];
  /** Estreias (a primeira vez jogando), as mais jogadas primeiro. */
  newGames: RecapGame[];
  returningGames: ReturningGame[];
  /** O primeiro jogo do ano (a primeira sessão). */
  firstGame: (TopGame & { playedOn: string }) | null;
  /** O jogo mais antigo jogado no ano, pelo ano de lançamento. */
  oldestGame: (TopGame & { releaseYear: number }) | null;
  /** Jogos lançados no próprio ano que foram jogados. */
  releasesPlayed: number;

  bestDay: Records["bestDay"];
  bestWeek: Records["bestWeek"];
  longestSession: Records["longestSession"];

  finished: FinishedGame[];
  finishedSummary: Records["finishedSummary"];
  /** Zerados por mês (1 a 12). */
  finishedByMonth: number[];
  /** O zerado mais rápido em relação ao tempo da história no IGDB (`ratio` < 1: mais rápido). */
  fastestFinish: { game: FinishedGame; ratio: number } | null;

  /** Avaliações feitas no ano (a mais recente de cada jogo). */
  ratings: {
    count: number;
    average: number | null;
    best: (TopGame & { rating: number }) | null;
    worst: (TopGame & { rating: number }) | null;
  };
  /** Jogos comprados ou resgatados no ano. */
  purchases: {
    games: number;
    /** Soma do que foi pago (centavos), só com preço informado. */
    spentCents: number;
    free: number;
    viaSubscription: number;
    /** Comprados no ano e nunca jogados (nem antes do Zerômetro). */
    neverPlayed: number;
  };
  achievements: {
    unlocked: number;
    games: number;
    rarest: RecapAchievement | null;
  };
  profile: RecapProfile;
  coinsEarned: number;

  /** Quem disputa o jogo do ano, na ordem do chaveamento (o 1º é o cabeça de chave). */
  candidates: YearCandidate[];
  award: YearAward | null;
  quiz: YearQuizQuestion[];
}

/** Os slides que viram imagem (sem compras: dinheiro não sai da tela de quem é). */
export const yearRecapImageSlideIds = [
  "intro",
  "hours",
  "rhythm",
  "games",
  "genres",
  "discoveries",
  "trophies",
  "critic",
  "summary",
] as const satisfies readonly YearSlide[];
export type YearRecapImageSlideId = (typeof yearRecapImageSlideIds)[number];

/** "zerometro-retrospectiva-2026-story.png". */
export function yearRecapImageFileName(year: number, variant: string): string {
  return `zerometro-retrospectiva-${year}-${variant}.png`;
}

export const yearRecapImageQuerySchema = z.object({
  year: yearSchema,
  format: z.enum(recapImageFormats).default("story"),
  /** Só um slide (sempre em stories); sem ele, a imagem geral. */
  slide: z.enum(yearRecapImageSlideIds).optional(),
  /** O tema na tela; vale se o perfil puder usar o tema, senão entra o dos ajustes. */
  theme: themeIdSchema.optional(),
});
