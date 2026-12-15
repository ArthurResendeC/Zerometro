import { vmsg } from "./i18n/validation";
import { z } from "zod";
import { addDays, isoDateSchema, localTimeSchema, zonedParts, zonedToInstant } from "./dates";
import { type GameStatus, platformNameSchema, type SessionSource } from "./domain";

// Contrato das sessões de jogo, compartilhado por API, frontend e MCP.

export const MAX_MINUTES_PER_DAY = 24 * 60;

/**
 * Quantos dos `minutes` de uma sessão que começou em `start` caem depois da meia-noite do dia em
 * que ela começou (no fuso). Divisão literal: 23:50–00:20 dá 10 min num dia e 20 no outro. Uma
 * sessão vai até 24h; se tocar um terceiro dia (dia de 23h no horário de verão), o excesso fica
 * no segundo.
 */
export function nextDayMinutes(start: Date, minutes: number, timeZone: string): number {
  const midnight = zonedToInstant(addDays(zonedParts(start, timeZone).date, 1), "00:00", timeZone);
  const before = Math.round((midnight.getTime() - start.getTime()) / 60_000);
  return Math.min(minutes, Math.max(0, minutes - before));
}

/** Os dias que uma sessão toca, com os minutos de cada um (o primeiro é o `playedOn`). */
export function sessionDays(session: {
  playedOn: string;
  minutes: number;
  nextDayMinutes: number;
}): { day: string; minutes: number }[] {
  const days = [{ day: session.playedOn, minutes: session.minutes - session.nextDayMinutes }];
  if (session.nextDayMinutes > 0) {
    days.push({ day: addDays(session.playedOn, 1), minutes: session.nextDayMinutes });
  }
  return days.filter((d) => d.minutes > 0);
}

export interface PlaySessionItem {
  id: number;
  gameId: number;
  gameName: string;
  /** Id do jogo no IGDB (endereço da página do jogo). */
  igdbId: number;
  coverImageId: string | null;
  /** YYYY-MM-DD no fuso do usuário. */
  playedOn: string;
  minutes: number;
  /** Dos `minutes`, quantos caíram no dia seguinte (sessão que atravessou a meia-noite). */
  nextDayMinutes: number;
  /** Início/fim (ISO UTC) quando a sessão veio do timer; nulos em registros manuais. */
  startedAt: string | null;
  endedAt: string | null;
  note: string | null;
  source: SessionSource;
  /**
   * Onde jogou (PC, PS5, Switch…): decide qual conta ligada desconta a sessão. Sem informar, vale a
   * da última sessão do jogo ou a plataforma do jogo; null se nenhuma.
   */
  platform: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Ofensiva (dias seguidos) antes e depois de uma escrita, para o cliente detectar marcos. */
export interface StreakChange {
  before: number;
  current: number;
}

export interface LogSessionResult {
  session: PlaySessionItem;
  /** Total jogado no dia da sessão (todos os jogos). */
  dayTotalMinutes: number;
  /** Total jogado nesse jogo. */
  gameTotalMinutes: number;
  /** Se registrar a sessão mudou o status do jogo (ex.: Próximos → Jogando). */
  statusChangedTo: GameStatus | null;
  /** Ofensiva antes e depois da sessão (ex.: 6 → 7). */
  streak: StreakChange;
  /** Reenvio de algo que já tinha chegado (mesmo `clientId`/alvo): nada mudou agora. */
  alreadySaved?: boolean;
}

const minutesSchema = z
  .number()
  .int(vmsg("session.wholeMinutes"))
  .min(1, vmsg("session.min"))
  .max(MAX_MINUTES_PER_DAY, vmsg("session.max"));

export const noteSchema = z.string().trim().max(500);

/** "Onde parei" da última sessão de um jogo (vazio apaga). */
export const lastSessionNoteSchema = z.object({ note: noteSchema });

export const sessionIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

export const logSessionSchema = z.object({
  gameId: z.number().int().positive(),
  minutes: minutesSchema,
  /** Padrão: hoje. */
  playedOn: isoDateSchema.optional(),
  note: noteSchema.optional(),
  /** Onde jogou; padrão: a da última sessão do jogo ou a do jogo. */
  platform: platformNameSchema.optional(),
  /** UUID gerado no aparelho (fila offline): reenviar o mesmo id não duplica a sessão. */
  clientId: z.uuid().optional(),
});
export type LogSessionInput = z.infer<typeof logSessionSchema>;

export const updateSessionSchema = z
  .object({
    minutes: minutesSchema,
    playedOn: isoDateSchema,
    note: noteSchema.nullable(),
    platform: platformNameSchema.nullable(),
    /** Só para sessões de timer: horários locais (HH:MM); fim antes do início = dia seguinte. */
    startTime: localTimeSchema,
    endTime: localTimeSchema,
  })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, vmsg("common.nothingToUpdate"));
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;

export const listSessionsQuerySchema = z.object({
  gameId: z.coerce.number().int().positive().optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});
export type ListSessionsQuery = Partial<z.output<typeof listSessionsQuerySchema>>;
