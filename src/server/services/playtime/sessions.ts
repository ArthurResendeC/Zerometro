import { and, desc, eq, isNotNull, isNull, notInArray, sql } from "drizzle-orm";
import { addDays, todayIn } from "../../../shared/dates";
import { type AccountSource, accountSources, sessionAccount } from "../../../shared/domain";
import { MAX_MINUTES_PER_DAY, nextDayMinutes, sessionDays } from "../../../shared/sessions";
import type { DbOrTx } from "../../db/client";
import { accountPlaytimes, games, libraryEntries, playSessions } from "../../db/schema";
import type { ServiceContext } from "../infra/context";
import { accountRow } from "./totals";
import { applySessionToEntry, minutesOnDay } from "../sessions";
import { placeSteamChunk } from "../steam/session-chunks";

// Horas das contas ligadas (Steam, PlayStation) viram sessões. A conta só manda o total de cada
// jogo (sem histórico por dia), então o que já estava lá na primeira sincronização fica como "antes
// do Zerômetro" e, daí em diante, a diferença entre duas sincronizações vira uma sessão da conta.
// Assim o tempo jogado na conta entra na ofensiva, no heatmap, nas estatísticas e nos objetivos.
//
// A base (`counted_minutes`/`_at`) é o total da conta já contado. Regras:
// - sem base: só marca (primeira sincronização, ou perfil novo);
// - total menor que a base (tempo escondido, reembolso): ignora;
// - timer rodando no jogo: espera (o tempo dele entraria duas vezes);
// - jogo que usa as sessões como fonte do tempo: a base avança sem criar sessão;
// - o timer e os registros manuais do jogo desde a base, na plataforma da conta
//   (`sessionAccount`), são descontados (são mais precisos);
// - sincronizações seguidas viram uma sessão só, com início e fim aproximados (regras em
//   `steam/session-chunks.ts`);
// - base antiga (mais de 3h: servidor fora do ar) ou sem espaço no dia: a sessão vai para o dia
//   em que jogou por último (se a conta mandar e for depois da base) ou para hoje, sem horário, e
//   o que não couber em 24h volta para os dias anteriores, até o dia da base.
//
// O "antes" de cada conta não é guardado: é a base menos as sessões que a conta já conta
// (`accountBeforeMinutes`). No modo contas, o total do jogo = o "antes" de cada conta + todas as
// sessões, ou seja, o total de cada conta + o jogado fora delas, sem contar nada duas vezes.

/** Até aqui desde a base, dá para estimar o início e o fim do que foi jogado. */
const ACCOUNT_TIMED_WINDOW_MS = 3 * 60 * 60_000;

export interface AccountPlaytimeSessions {
  /** Minutos que viraram sessão nesta sincronização. */
  minutes: number;
  /** Dias das sessões criadas (mais recente primeiro). */
  days: string[];
}

const none: AccountPlaytimeSessions = { minutes: 0, days: [] };

/**
 * Compara o total da conta com a base e cria as sessões do que foi jogado desde então. Roda na
 * transação da sincronização; `game` é o jogo na conta agora e `platform`, onde as sessões novas
 * foram jogadas (PC na Steam; PS4/PS5 na PlayStation, do título).
 */
export function countAccountPlaytime(
  tx: DbOrTx,
  ctx: ServiceContext,
  source: AccountSource,
  gameId: number,
  game: { minutes: number; lastPlayedAt: Date | null; platform: string },
): AccountPlaytimeSessions {
  const scope = { db: tx, userId: ctx.userId };
  const entry = tx
    .select({
      gameId: libraryEntries.gameId,
      name: games.name,
      status: libraryEntries.status,
      startedAt: libraryEntries.startedAt,
      finishedAt: libraryEntries.finishedAt,
      playtimeSource: libraryEntries.playtimeSource,
    })
    .from(libraryEntries)
    .innerJoin(games, eq(games.id, libraryEntries.gameId))
    .where(and(eq(libraryEntries.userId, ctx.userId), eq(libraryEntries.gameId, gameId)))
    .get();
  const account = tx
    .select({
      countedMinutes: accountPlaytimes.countedMinutes,
      countedAt: accountPlaytimes.countedAt,
    })
    .from(accountPlaytimes)
    .where(accountRow(ctx, source, gameId))
    .get();
  if (!entry || !account) return none;

  const now = ctx.now.toISOString();
  const advance = () =>
    tx
      .update(accountPlaytimes)
      .set({ countedMinutes: game.minutes, countedAt: now })
      .where(accountRow(ctx, source, gameId))
      .run();

  if (account.countedMinutes === null || account.countedAt === null) {
    advance();
    return none;
  }
  const { countedAt } = account;
  if (timerRunningOn(tx, ctx.userId, gameId)) return none;
  const delta = game.minutes - account.countedMinutes;
  // O total caiu: tempo de jogo escondido (tudo 0) ou reembolso. A base fica onde está, senão
  // voltar a mostrar o tempo viraria uma sessão enorme.
  if (delta < 0) return none;
  // Sem mudança: a base avança no tempo (o que for registrado depois não é descontado à toa).
  if (delta === 0 || entry.playtimeSource !== "accounts") {
    advance();
    return none;
  }

  const sole = soleAccountOf(tx, ctx.userId, gameId);
  const logged = tx
    .select({
      minutes: playSessions.minutes,
      source: playSessions.source,
      platform: playSessions.platform,
    })
    .from(playSessions)
    .where(
      and(
        eq(playSessions.userId, ctx.userId),
        eq(playSessions.gameId, gameId),
        notInArray(playSessions.source, [...accountSources]),
        isNotNull(playSessions.minutes),
        sql`coalesce(${playSessions.endedAt}, ${playSessions.createdAt}) > ${countedAt}`,
      ),
    )
    .all()
    .filter((s) => sessionAccount(s, sole) === source)
    .reduce((sum, s) => sum + (s.minutes ?? 0), 0);
  advance();
  let remaining = delta - logged;
  if (remaining <= 0) return none;

  const timed = placeTimed(tx, ctx, source, game.platform, { ...entry, countedAt }, remaining);
  if (timed) return timed;

  const floor = todayIn(ctx.timeZone, new Date(countedAt));
  const playedAt =
    game.lastPlayedAt && game.lastPlayedAt.toISOString() > countedAt ? game.lastPlayedAt : ctx.now;
  let day = todayIn(ctx.timeZone, playedAt);
  if (day > ctx.today) day = ctx.today;
  const result: AccountPlaytimeSessions = { minutes: 0, days: [] };
  while (remaining > 0 && day >= floor) {
    const minutes = Math.min(remaining, MAX_MINUTES_PER_DAY - minutesOnDay(scope, day));
    if (minutes > 0) {
      tx.insert(playSessions)
        .values({
          userId: ctx.userId,
          gameId,
          playedOn: day,
          minutes,
          source,
          platform: game.platform,
        })
        .run();
      applySessionToEntry(scope, entry, day);
      result.minutes += minutes;
      result.days.push(day);
      remaining -= minutes;
    }
    day = addDays(day, -1);
  }
  return result;
}

type AccountEntry = Parameters<typeof applySessionToEntry>[1] & {
  gameId: number;
  countedAt: string;
};

/** Estende a sessão da sincronização anterior ou cria uma com horário; null = caminho sem horário. */
function placeTimed(
  tx: DbOrTx,
  ctx: ServiceContext,
  source: AccountSource,
  platform: string,
  entry: AccountEntry,
  minutes: number,
): AccountPlaytimeSessions | null {
  const from = new Date(entry.countedAt);
  if (ctx.now.getTime() - from.getTime() > ACCOUNT_TIMED_WINDOW_MS) return null;
  const scope = { db: tx, userId: ctx.userId };
  const previous = tx
    .select({
      id: playSessions.id,
      minutes: playSessions.minutes,
      endedAt: playSessions.endedAt,
    })
    .from(playSessions)
    .where(
      and(
        eq(playSessions.userId, ctx.userId),
        eq(playSessions.gameId, entry.gameId),
        eq(playSessions.source, source),
        isNotNull(playSessions.endedAt),
      ),
    )
    .orderBy(desc(playSessions.endedAt))
    .get();
  const placement = placeSteamChunk(
    { minutes, from, to: ctx.now },
    previous
      ? { minutes: previous.minutes ?? 0, endedAt: new Date(previous.endedAt as string) }
      : null,
  );
  // O dia é sempre o do início (estender recalcula o início como fim − minutos).
  const day = todayIn(ctx.timeZone, placement.startedAt);
  // A sessão inteira (já com o pedaço novo), dividida na meia-noite se passou dela.
  const spill = nextDayMinutes(placement.startedAt, placement.minutes, ctx.timeZone);
  const days = sessionDays({ playedOn: day, minutes: placement.minutes, nextDayMinutes: spill });
  const exclude = placement.extend && previous ? previous.id : undefined;
  const overflows = days.some(
    (d) => d.minutes + minutesOnDay(scope, d.day, exclude) > MAX_MINUTES_PER_DAY,
  );
  if (overflows) return null;

  const times = {
    minutes: placement.minutes,
    nextDayMinutes: spill,
    startedAt: placement.startedAt.toISOString(),
    endedAt: placement.endedAt.toISOString(),
  };
  if (placement.extend && previous) {
    tx.update(playSessions)
      .set({ ...times, playedOn: day })
      .where(eq(playSessions.id, previous.id))
      .run();
  } else {
    tx.insert(playSessions)
      .values({
        userId: ctx.userId,
        gameId: entry.gameId,
        playedOn: day,
        source,
        platform,
        ...times,
      })
      .run();
    applySessionToEntry(scope, entry, day);
  }
  return { minutes, days: days.map((d) => d.day) };
}

function timerRunningOn(db: DbOrTx, userId: string, gameId: number): boolean {
  return Boolean(
    db
      .select({ id: playSessions.id })
      .from(playSessions)
      .where(
        and(
          eq(playSessions.userId, userId),
          eq(playSessions.gameId, gameId),
          isNull(playSessions.minutes),
        ),
      )
      .get(),
  );
}

/** A conta, quando o jogo tem uma só: as sessões sem plataforma contam para ela. */
function soleAccountOf(db: DbOrTx, userId: string, gameId: number): AccountSource | null {
  const rows = db
    .select({ source: accountPlaytimes.source })
    .from(accountPlaytimes)
    .where(and(eq(accountPlaytimes.userId, userId), eq(accountPlaytimes.gameId, gameId)))
    .all();
  return rows.length === 1 ? rows[0]!.source : null;
}
