import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { type AccountSource, sessionAccount } from "../../../shared/domain";
import type { DbOrTx } from "../../db/client";
import { accountPlaytimes, playSessions } from "../../db/schema";
import type { ServiceContext } from "../infra/context";

// O tempo de cada jogo nas contas ligadas (`account_playtimes`): ler, com o "antes" de cada conta,
// e gravar o total visto. Transformar a diferença em sessões fica em `sessions.ts`.

export const accountRow = (ctx: { userId: string }, source: AccountSource, gameId: number) =>
  and(
    eq(accountPlaytimes.userId, ctx.userId),
    eq(accountPlaytimes.gameId, gameId),
    eq(accountPlaytimes.source, source),
  );

/** Grava o total visto na conta agora (null: o jogo não está mais na conta). */
export function recordAccountTotal(
  tx: DbOrTx,
  ctx: ServiceContext,
  source: AccountSource,
  gameId: number,
  minutes: number | null,
): void {
  const syncedAt = ctx.now.toISOString();
  tx.insert(accountPlaytimes)
    .values({ userId: ctx.userId, gameId, source, minutes, syncedAt })
    .onConflictDoUpdate({
      target: [accountPlaytimes.userId, accountPlaytimes.gameId, accountPlaytimes.source],
      set: { minutes, syncedAt },
    })
    .run();
}

/** Conferidos agora sem mudança: só a data da sincronização anda. */
export function markAccountSynced(
  tx: DbOrTx,
  ctx: ServiceContext,
  source: AccountSource,
  gameIds: number[],
): void {
  if (gameIds.length === 0) return;
  tx.update(accountPlaytimes)
    .set({ syncedAt: ctx.now.toISOString() })
    .where(
      and(
        eq(accountPlaytimes.userId, ctx.userId),
        eq(accountPlaytimes.source, source),
        inArray(accountPlaytimes.gameId, gameIds),
      ),
    )
    .run();
}

/**
 * Total que já vem de fora (importação da conta): vale como "antes", e só o jogado daqui em diante
 * vira sessão. Sem `syncedAt` de propósito: o jogo conta como "nunca sincronizado" (se a
 * importação parar no meio, a sincronização automática termina).
 */
export function seedAccountTotal(
  tx: DbOrTx,
  ctx: ServiceContext,
  source: AccountSource,
  gameId: number,
  minutes: number,
): void {
  const now = ctx.now.toISOString();
  tx.insert(accountPlaytimes)
    .values({
      userId: ctx.userId,
      gameId,
      source,
      minutes,
      countedMinutes: minutes,
      countedAt: now,
    })
    .onConflictDoUpdate({
      target: [accountPlaytimes.userId, accountPlaytimes.gameId, accountPlaytimes.source],
      set: { minutes, countedMinutes: minutes, countedAt: now },
    })
    .run();
}

/** Perfil trocado: as horas da outra conta não servem de base. */
export function resetAccountBaselines(db: DbOrTx, userId: string, source: AccountSource): void {
  db.update(accountPlaytimes)
    .set({ countedMinutes: null, countedAt: null })
    .where(and(eq(accountPlaytimes.userId, userId), eq(accountPlaytimes.source, source)))
    .run();
}

export interface AccountPlaytimeRow {
  gameId: number;
  source: AccountSource;
  minutes: number | null;
  syncedAt: string | null;
  /** O "antes do Zerômetro" desta conta; null: sem base (ainda não conta). */
  beforeMinutes: number | null;
}

/**
 * As contas de cada jogo do usuário, com o "antes" de cada uma: a base menos as sessões que a
 * conta já conta (as dela e as registradas na plataforma dela até a base), nunca negativo.
 */
export function listAccountPlaytimes(
  db: DbOrTx,
  userId: string,
  gameIds: number[],
): Map<number, AccountPlaytimeRow[]> {
  if (gameIds.length === 0) return new Map();
  const rows = db
    .select({
      id: accountPlaytimes.id,
      gameId: accountPlaytimes.gameId,
      source: accountPlaytimes.source,
      minutes: accountPlaytimes.minutes,
      syncedAt: accountPlaytimes.syncedAt,
      countedMinutes: accountPlaytimes.countedMinutes,
      countedAt: accountPlaytimes.countedAt,
    })
    .from(accountPlaytimes)
    .where(and(eq(accountPlaytimes.userId, userId), inArray(accountPlaytimes.gameId, gameIds)))
    .orderBy(accountPlaytimes.gameId, accountPlaytimes.source)
    .all();
  const byGame = Map.groupBy(rows, (row) => row.gameId);

  // Sessões dos jogos com conta, por fonte e plataforma; as registradas (não da conta) só valem
  // até a base de cada conta, então vêm com a data.
  const sessions = db
    .select({
      gameId: playSessions.gameId,
      source: playSessions.source,
      platform: playSessions.platform,
      at: sql<string>`coalesce(${playSessions.endedAt}, ${playSessions.createdAt})`,
      minutes: sql<number>`${playSessions.minutes}`,
    })
    .from(playSessions)
    .where(
      and(
        eq(playSessions.userId, userId),
        isNotNull(playSessions.minutes),
        inArray(playSessions.gameId, [...byGame.keys()]),
      ),
    )
    .all();
  const sessionsByGame = Map.groupBy(sessions, (s) => s.gameId);

  const result = new Map<number, AccountPlaytimeRow[]>();
  for (const [id, accounts] of byGame) {
    const sole = accounts.length === 1 ? accounts[0]!.source : null;
    const played = sessionsByGame.get(id) ?? [];
    result.set(
      id,
      accounts.map((account) => {
        let beforeMinutes: number | null = null;
        if (account.countedMinutes !== null && account.countedAt !== null) {
          const counted = played
            .filter(
              (s) =>
                sessionAccount(s, sole) === account.source &&
                (s.source === account.source || s.at <= (account.countedAt as string)),
            )
            .reduce((sum, s) => sum + s.minutes, 0);
          beforeMinutes = Math.max(0, account.countedMinutes - counted);
        }
        return {
          gameId: id,
          source: account.source,
          minutes: account.minutes,
          syncedAt: account.syncedAt,
          beforeMinutes,
        };
      }),
    );
  }
  return result;
}
