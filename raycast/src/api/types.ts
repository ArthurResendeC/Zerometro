// Recorte do contrato da API do Zerômetro, só com o que a extensão usa. A fonte de verdade fica em
// src/shared (timer.ts, sessions.ts, library.ts, domain.ts): a extensão não importa de lá para
// continuar autossuficiente (o `ray build` e a Raycast Store esperam isso).

export type GameStatus =
  "playing" | "endless" | "finished" | "backlog" | "wishlist" | "paused" | "dropped" | "archived";

export const gameStatusLabels: Record<GameStatus, string> = {
  playing: "Jogando",
  endless: "Sem fim",
  finished: "Zerado",
  backlog: "Próximos",
  wishlist: "Desejos",
  paused: "Pausado",
  dropped: "Abandonado",
  archived: "Arquivado",
};

export interface ActiveSession {
  id: number;
  gameId: number;
  igdbId: number;
  gameName: string;
  coverImageId: string | null;
  /** ISO UTC. */
  startedAt: string;
  note: string | null;
}

export interface TimerState {
  active: ActiveSession | null;
  /** Hora do servidor (ISO), para corrigir a diferença de relógio. */
  now: string;
}

interface StreakChange {
  before: number;
  current: number;
}

export type StopTimerResult =
  | { discarded: true; gameName: string }
  | {
      discarded: false;
      session: { gameName: string; minutes: number };
      dayTotalMinutes: number;
      gameTotalMinutes: number;
      statusChangedTo: GameStatus | null;
      streak: StreakChange;
      alreadySaved?: boolean;
    };

export interface StartTimerResult {
  active: ActiveSession | null;
  alreadyRunning: boolean;
  stopped: StopTimerResult | null;
  statusChangedTo: GameStatus | null;
  alreadySaved?: boolean;
}

export interface LibraryItem {
  gameId: number;
  igdbId: number;
  name: string;
  coverImageId: string | null;
  status: GameStatus;
  platformPlayed: string | null;
  releaseYear: number | null;
  updatedAt: string;
}

export interface LibraryList {
  items: LibraryItem[];
}
