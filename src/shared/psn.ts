import { vmsg } from "./i18n/validation";
import { z } from "zod";
import { type GameStatus, gameStatusSchema } from "./domain";

/** O que o admin vê da credencial da PSN do servidor (nunca os tokens). */
export interface PsnCredentialStatus {
  configured: boolean;
  /** A conta do Zerômetro na PSN: quem quiser privacidade "Somente amigos" adiciona esta. */
  onlineId: string | null;
  configuredAt: string | null;
  /** Última vez que a Sony aceitou a credencial. */
  lastOkAt: string | null;
  /** Até quando vale o refresh token atual (renovado sozinho enquanto o NPSSO valer). */
  refreshExpiresAt: string | null;
  /** O que deu errado (o NPSSO venceu, a Sony recusou…); null = tudo certo. */
  problem: string | null;
}

/**
 * O NPSSO: 64 letras e números. Aceita colar a resposta inteira de
 * https://ca.account.sony.com/api/v1/ssocookie (`{"npsso":"…"}`).
 */
export const psnNpssoSchema = z.preprocess(
  (value) =>
    typeof value === "string"
      ? (/"npsso"\s*:\s*"([^"]*)"/.exec(value)?.[1] ?? value).trim()
      : value,
  z.string().regex(/^[A-Za-z0-9]{64}$/, vmsg("psn.npsso")),
);

export const setPsnCredentialSchema = z.object({ npsso: psnNpssoSchema });
export type SetPsnCredentialInput = z.infer<typeof setPsnCredentialSchema>;

/** PSN ID (onlineId): 3 a 16 letras, números, - e _. */
export const psnOnlineIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z][A-Za-z0-9_-]{2,15}$/, vmsg("psn.id"));

// ---------------------------------------------------------------------------
// O PSN ID de cada um: de onde vêm as horas (PS4/PS5) e os troféus.

export const linkPsnSchema = z.object({ onlineId: psnOnlineIdSchema });
export type LinkPsnInput = z.infer<typeof linkPsnSchema>;

export interface PsnProfile {
  accountId: string;
  onlineId: string;
  avatarUrl: string | null;
  linkedAt: string;
}

/** A última rodada (automática ou manual) e se deu erro. */
export interface PsnSyncState {
  lastRunAt: string;
  lastError: { message: string; at: string } | null;
}

/** O que mudou num jogo da biblioteca numa rodada. */
export interface PsnGameSync {
  gameId: number;
  name: string;
  /** Tempo total na PSN (todas as versões do jogo). null: sem tempo (PS3, Vita, só troféus). */
  minutes: number | null;
  /** Quanto virou sessão agora (só no jogo com as contas como fonte do tempo). */
  sessionMinutes: number;
  newUnlocks: number;
  /** Ligou a lista de troféus da PSN ao jogo nesta rodada. */
  linkedSet: boolean;
  error: string | null;
}

export interface PsnSync {
  syncedAt: string;
  /** Só os jogos em que algo mudou. */
  games: PsnGameSync[];
  newUnlocks: number;
}

/** "Sincronizar" em segundo plano (a primeira pode levar minutos: uma chamada por lista). */
export interface PsnSyncRun {
  status: "running" | "done" | "failed";
  startedAt: string;
  finishedAt: string | null;
  /** Listas de troféus buscadas / a buscar. */
  done: number;
  total: number;
  result: PsnSync | null;
  error: string | null;
}

/** `GET /api/psn`: tudo o que o cartão dos Ajustes precisa. */
export interface PsnStatus {
  /** O admin ligou a PlayStation no servidor. */
  enabled: boolean;
  /** A conta do Zerômetro na PSN: quem usa "Somente amigos" manda o pedido de amizade para ela. */
  serverOnlineId: string | null;
  profile: PsnProfile | null;
  state: PsnSyncState | null;
  run: PsnSyncRun | null;
}

// ---------------------------------------------------------------------------
// Importar: os jogos da conta que ainda não estão no Zerômetro.

export interface PsnImportCandidate {
  conceptId: number;
  igdbId: number;
  /** Nome no IGDB (o que fica na biblioteca). */
  name: string;
  /** Nome na PSN, quando é outro. */
  psnName: string | null;
  coverImageId: string | null;
  releaseYear: number | null;
  minutes: number;
  /** PS4 ou PS5 (a versão mais jogada). */
  platform: string | null;
  lastPlayedAt: string;
  /** % de troféus, se a lista foi achada. */
  trophyProgress: number | null;
  suggestedStatus: GameStatus;
  ignored: boolean;
}

export interface PsnImportPreview {
  /** Mais jogados primeiro. */
  candidates: PsnImportCandidate[];
  /** Na conta, mas o IGDB não achou (dá para adicionar pela busca). */
  unmatched: { conceptId: number; name: string; minutes: number }[];
  inLibrary: number;
}

const conceptIdSchema = z.number().int().positive();

export const psnImportSchema = z.object({
  games: z
    .array(z.object({ conceptId: conceptIdSchema, status: gameStatusSchema.optional() }))
    .max(2000, vmsg("import.max")),
  ignore: z.array(conceptIdSchema).max(20_000).default([]),
});
export type PsnImportInput = z.input<typeof psnImportSchema>;

export interface PsnImportResult {
  /** Entraram com o tempo da PSN; os troféus vêm na sincronização que começa em seguida. */
  added: { gameId: number; conceptId: number; name: string; status: GameStatus }[];
  skipped: { conceptId: number; reason: string }[];
  ignored: number;
}
