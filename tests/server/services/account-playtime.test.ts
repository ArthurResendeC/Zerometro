import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import type { AccountSource } from "@shared/domain";
import type { LogSessionInput } from "@shared/sessions";
import { playSessions } from "@server/db/schema";
import { createFakeIgdb, createTestContext, fakeIgdbGame, TEST_NOW } from "@tests/helpers/server";
import { countAccountPlaytime } from "@server/services/playtime/sessions";
import { recordAccountTotal } from "@server/services/playtime/totals";
import type { ServiceContext } from "@server/services/infra/context";
import { addToLibrary, getLibraryItem, updateLibraryEntry } from "@server/services/library";
import { listSessions, logSession } from "@server/services/sessions";

// O mesmo jogo na Steam e na PlayStation (e um pouco no Switch): cada conta conta o seu, o total
// é a soma, e o timer só é descontado da conta da plataforma em que foi jogado.

const igdb = createFakeIgdb([fakeIgdbGame()]);
const PLATFORM: Record<AccountSource, string> = { steam: "PC", psn: "PS5" };

let ctx: ServiceContext;
let gameId: number;

/** O contexto `min` minutos depois de TEST_NOW (o relógio anda entre as sincronizações). */
const at = (min: number): ServiceContext => ({
  ...ctx,
  now: new Date(TEST_NOW.getTime() + min * 60_000),
});

/** Sincroniza uma conta: grava o total e transforma a diferença em sessão. */
function sync(min: number, source: AccountSource, minutes: number) {
  const later = at(min);
  return ctx.db.transaction((tx) => {
    recordAccountTotal(tx, later, source, gameId, minutes);
    return countAccountPlaytime(tx, later, source, gameId, {
      minutes,
      lastPlayedAt: null,
      platform: PLATFORM[source],
    });
  });
}

/** Registra uma sessão como se fosse em `min` (o desconto compara com a hora do registro). */
function log(min: number, input: Omit<LogSessionInput, "gameId">) {
  const { session } = logSession(at(min), { gameId, ...input });
  ctx.db
    .update(playSessions)
    .set({ createdAt: at(min).now.toISOString() })
    .where(eq(playSessions.id, session.id))
    .run();
  return session;
}

const item = () => getLibraryItem(ctx, gameId);
const bySource = () =>
  listSessions(ctx, { gameId })
    .map((s) => [s.source, s.platform, s.minutes])
    .toSorted();

beforeEach(async () => {
  ctx = createTestContext();
  gameId = (await addToLibrary(ctx, igdb, { igdbId: 114283, status: "playing" })).gameId;
});

/** Contas como fonte do tempo (só dá depois de sincronizar alguma). */
const useAccounts = () => updateLibraryEntry(ctx, gameId, { playtimeSource: "accounts" });

describe("duas contas no mesmo jogo", () => {
  test("cada conta conta o seu e o total é a soma, mais o jogado fora delas", () => {
    // Primeira sincronização de cada conta: o total vira "antes".
    sync(0, "steam", 600);
    sync(0, "psn", 1200);
    useAccounts();
    expect(item()).toMatchObject({ minutesPlayed: 1800, sessionMinutes: 0 });
    expect(item().accounts).toEqual([
      { source: "psn", minutes: 1200, syncedAt: at(0).now.toISOString(), beforeMinutes: 1200 },
      { source: "steam", minutes: 600, syncedAt: at(0).now.toISOString(), beforeMinutes: 600 },
    ]);

    // No Switch: nenhuma conta conta, entra por cima.
    log(10, { minutes: 30, platform: "Switch" });
    expect(item().minutesPlayed).toBe(1830);

    // 1h no PC pelo timer e a Steam cresceu 100: só os 40 que faltam viram sessão da Steam.
    log(20, { minutes: 60, platform: "PC" });
    expect(sync(30, "steam", 700).minutes).toBe(40);
    // ...e a PlayStation, que não cresceu, não desconta nada.
    expect(sync(30, "psn", 1200).minutes).toBe(0);
    expect(item().minutesPlayed).toBe(700 + 1200 + 30);

    // 20 min no PS5 e a PSN cresceu 50: 30 viram sessão da PSN, no PS5; a Steam não muda.
    log(40, { minutes: 20, platform: "PS5" });
    expect(sync(50, "psn", 1250).minutes).toBe(30);
    expect(sync(50, "steam", 700).minutes).toBe(0);
    expect(item().minutesPlayed).toBe(700 + 1250 + 30);

    expect(bySource()).toEqual([
      ["manual", "PC", 60],
      ["manual", "PS5", 20],
      ["manual", "Switch", 30],
      ["psn", "PS5", 30],
      ["steam", "PC", 40],
    ]);
    // O "antes" de cada conta não muda com o que vira sessão.
    expect(item().accounts.map((a) => [a.source, a.beforeMinutes])).toEqual([
      ["psn", 1200],
      ["steam", 600],
    ]);
  });

  test("no modo sessões as contas só marcam a base; voltar para as contas não conta duas vezes", () => {
    updateLibraryEntry(ctx, gameId, { priorMinutes: 90 });
    sync(0, "steam", 600);
    log(10, { minutes: 60, platform: "PC" });
    expect(sync(20, "steam", 660).minutes).toBe(0);
    expect(item().minutesPlayed).toBe(90 + 60);

    // Nas contas: o total da Steam (o PC já está nele); o "antes" manual fica guardado.
    useAccounts();
    expect(item()).toMatchObject({ minutesPlayed: 660, priorMinutes: 90 });
  });

  test("jogado em outra plataforma soma ao total das contas, e só no modo contas", () => {
    sync(0, "steam", 600);
    useAccounts();
    updateLibraryEntry(ctx, gameId, { outsideMinutes: 1590 }); // 26h30
    expect(item()).toMatchObject({ minutesPlayed: 600 + 1590, outsideMinutes: 1590 });

    // A Steam continua sincronizando por cima, sem mexer nele nem contar duas vezes.
    expect(sync(30, "steam", 660).minutes).toBe(60);
    expect(item()).toMatchObject({ minutesPlayed: 660 + 1590, sessionMinutes: 60 });

    // Pelas sessões, fica guardado e não conta.
    updateLibraryEntry(ctx, gameId, { playtimeSource: "sessions" });
    expect(item()).toMatchObject({ minutesPlayed: 60, outsideMinutes: 1590 });
  });

  test("sem plataforma: conta para a conta, se o jogo só tem uma", () => {
    sync(0, "steam", 600);
    useAccounts();
    log(10, { minutes: 60 }); // jogo sem plataforma: a sessão também fica sem
    expect(sync(20, "steam", 660).minutes).toBe(0);
    expect(item().minutesPlayed).toBe(660);
  });

  test("o jogo sai da conta: as horas já contadas ficam; voltando, só o que cresceu vira sessão", () => {
    sync(0, "steam", 600);
    useAccounts();
    expect(sync(30, "steam", 660).minutes).toBe(60);

    // A Steam parou de informar o jogo (reembolso, biblioteca compartilhada que acabou...).
    ctx.db.transaction((tx) => recordAccountTotal(tx, at(60), "steam", gameId, null));
    expect(item().accounts[0]).toMatchObject({ minutes: null, beforeMinutes: 600 });
    // As horas foram jogadas: não somem (antes da integração com a PSN, caía para 0).
    expect(item().minutesPlayed).toBe(660);

    // Voltou para a conta com mais 40: só eles viram sessão.
    expect(sync(90, "steam", 700).minutes).toBe(40);
    expect(item().minutesPlayed).toBe(700);
  });

  test("conta ainda sem base: o jogo continua pelas sessões", () => {
    updateLibraryEntry(ctx, gameId, { priorMinutes: 45 });
    ctx.db.transaction((tx) => recordAccountTotal(tx, ctx, "psn", gameId, 500));
    // Sem base ainda (a primeira contagem não rodou).
    expect(item().accounts[0]?.beforeMinutes).toBeNull();
    // ...mas já sincronizou, então pode: e a próxima sincronização marca a base.
    useAccounts();
    expect(item().minutesPlayed).toBe(45);
    sync(10, "psn", 500);
    expect(item().minutesPlayed).toBe(500);
  });
});
