import { and, asc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { todayIn } from "../../shared/dates";
import { DEFAULT_WEIGHTS } from "../../shared/rating-criteria";
import { nextDayMinutes } from "../../shared/sessions";
import { groupSteamChunks } from "../services/steam-session-chunks";
import type { Db, Tx } from "./client";
import { kv, libraryEntries, playSessions, ratings } from "./schema";

// Migrations de dados em TS, para o que não dá para escrever em SQL. Rodam uma vez, depois das
// migrations do Drizzle (o schema já está atual), cada uma numa transação; a chave
// `data-migration:<nome>` no kv marca as que já rodaram.

interface DataMigration {
  name: string;
  run: (tx: Tx, options: { timeZone: string }) => void;
}

const migrations: DataMigration[] = [
  {
    // A nota 1–10 da biblioteca vira uma avaliação só com a nota de coração (modo "gut"), e
    // `library_entries.rating` passa a ser o cache da final da avaliação mais recente.
    name: "ratings-from-legacy",
    run(tx) {
      const rated = tx
        .select({
          userId: libraryEntries.userId,
          gameId: libraryEntries.gameId,
          rating: libraryEntries.rating,
          updatedAt: libraryEntries.updatedAt,
        })
        .from(libraryEntries)
        .where(isNotNull(libraryEntries.rating))
        .all();
      for (const entry of rated) {
        const already = tx
          .select({ id: ratings.id })
          .from(ratings)
          .where(and(eq(ratings.userId, entry.userId), eq(ratings.gameId, entry.gameId)))
          .get();
        if (already || entry.rating === null) continue;
        tx.insert(ratings)
          .values({
            userId: entry.userId,
            gameId: entry.gameId,
            scores: {},
            weights: DEFAULT_WEIGHTS,
            preset: "default",
            enjoyment: entry.rating,
            weighted: null,
            final: entry.rating,
            mode: "gut",
            // Quando a nota foi dada não ficou guardado; a última mudança na entrada é o melhor palpite.
            createdAt: entry.updatedAt,
            updatedAt: entry.updatedAt,
          })
          .run();
      }
    },
  },
  {
    // Antes, cada sincronização da Steam virava uma sessão sem horário (4h jogadas = 4 sessões
    // de 1h). Reagrupa com a regra nova, usando o created_at como a hora da sincronização. Só as
    // que ficaram no dia da sincronização: as que foram jogadas para trás (base antiga) ficam.
    name: "regroup-steam-sessions",
    run(tx, { timeZone }) {
      const rows = tx
        .select({
          id: playSessions.id,
          userId: playSessions.userId,
          gameId: playSessions.gameId,
          playedOn: playSessions.playedOn,
          minutes: playSessions.minutes,
          createdAt: playSessions.createdAt,
        })
        .from(playSessions)
        .where(
          and(
            eq(playSessions.source, "steam"),
            isNull(playSessions.startedAt),
            isNotNull(playSessions.minutes),
          ),
        )
        .orderBy(
          asc(playSessions.userId),
          asc(playSessions.gameId),
          asc(playSessions.createdAt),
          asc(playSessions.id),
        )
        .all()
        .filter((row) => row.playedOn === todayIn(timeZone, new Date(row.createdAt)));

      const byGame = Map.groupBy(rows, (row) => `${row.userId}:${row.gameId}`);
      for (const chunks of byGame.values()) {
        const { groupOf, sessions } = groupSteamChunks(
          chunks.map((row) => ({ minutes: row.minutes ?? 0, syncedAt: new Date(row.createdAt) })),
        );
        sessions.forEach((session, index) => {
          const ids = chunks.filter((_, i) => groupOf[i] === index).map((row) => row.id);
          const [keep, ...merged] = ids;
          if (keep === undefined) return;
          tx.update(playSessions)
            .set({
              playedOn: todayIn(timeZone, session.startedAt),
              minutes: session.minutes,
              startedAt: session.startedAt.toISOString(),
              endedAt: session.endedAt.toISOString(),
            })
            .where(eq(playSessions.id, keep))
            .run();
          if (merged.length > 0)
            tx.delete(playSessions).where(inArray(playSessions.id, merged)).run();
        });
      }
    },
  },
  {
    // Sessões com horário que atravessaram a meia-noite contavam inteiras no dia do início.
    // Reparte: a parte depois da meia-noite passa a contar no dia seguinte (ofensiva, moedas…).
    name: "split-sessions-at-midnight",
    run(tx, { timeZone }) {
      splitSessionsAtMidnight(tx, timeZone);
    },
  },
];

/**
 * Recalcula `next_day_minutes` de todas as sessões encerradas com horário. Também usada pelos
 * seeds, que gravam sessões direto no banco.
 */
export function splitSessionsAtMidnight(tx: Tx | Db, timeZone: string): number {
  const rows = tx
    .select({
      id: playSessions.id,
      minutes: playSessions.minutes,
      startedAt: playSessions.startedAt,
      nextDayMinutes: playSessions.nextDayMinutes,
    })
    .from(playSessions)
    .where(and(isNotNull(playSessions.startedAt), isNotNull(playSessions.minutes)))
    .all();
  let changed = 0;
  for (const row of rows) {
    const spill = nextDayMinutes(new Date(row.startedAt as string), row.minutes ?? 0, timeZone);
    if (spill === row.nextDayMinutes) continue;
    tx.update(playSessions).set({ nextDayMinutes: spill }).where(eq(playSessions.id, row.id)).run();
    changed++;
  }
  return changed;
}

export function runDataMigrations(db: Db, timeZone: string): void {
  for (const migration of migrations) {
    const key = `data-migration:${migration.name}`;
    if (db.select({ key: kv.key }).from(kv).where(eq(kv.key, key)).get()) continue;
    db.transaction((tx) => {
      migration.run(tx, { timeZone });
      tx.insert(kv).values({ key, value: new Date().toISOString() }).run();
    });
  }
}
