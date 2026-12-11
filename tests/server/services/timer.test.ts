import { beforeEach, describe, expect, test } from "bun:test";
import { createTestDb, type Db } from "@server/db/client";
import { NotFoundError, TimerActiveError, ValidationError } from "@server/errors";
import {
  createFakeIgdb,
  createTestClock,
  createTestUser,
  fakeIgdbGame,
  TEST_USER_ID,
} from "@tests/helpers/server";
import { createContext } from "@server/services/infra/context";
import { addToLibrary, getLibraryItem } from "@server/services/library";
import { listSessions, logSession, updateSession } from "@server/services/sessions";
import { getStats } from "@server/services/stats";
import { cancelTimer, getActiveSession, startTimer, stopTimer } from "@server/services/timer";

// Horários em São Paulo (UTC-3): "2026-11-19T18:00Z" = 15:00 local.
const at = (local: string) => new Date(`${local}:00-03:00`);
const iso = (local: string) => at(local).toISOString();

const igdb = createFakeIgdb([
  fakeIgdbGame(),
  fakeIgdbGame({ igdbId: 12517, name: "Undertale", timeToBeat: null }),
]);

let db: Db;
let clock: ReturnType<typeof createTestClock>;
let persona: number;
let undertale: number;
const ctx = () => createContext(db, clock, "web", TEST_USER_ID);

beforeEach(async () => {
  db = createTestDb();
  createTestUser(db);
  clock = createTestClock(at("2026-11-19T15:00"));
  persona = (await addToLibrary(ctx(), igdb, { igdbId: 114283, status: "backlog" })).gameId;
  undertale = (await addToLibrary(ctx(), igdb, { igdbId: 12517, status: "playing" })).gameId;
});

describe("start/stop", () => {
  test("começar cria a sessão ativa e move Próximos para Jogando", () => {
    const result = startTimer(ctx(), { gameId: persona });

    expect(result).toMatchObject({
      alreadyRunning: false,
      stopped: null,
      statusChangedTo: "playing",
    });
    expect(result.active).toMatchObject({
      gameName: "Persona 5 Royal",
      playedOn: "2026-11-19",
      startedAt: "2026-11-19T18:00:00.000Z",
    });
    expect(getLibraryItem(ctx(), persona)).toMatchObject({
      status: "playing",
      startedAt: "2026-11-19",
    });
  });

  test("parar fecha a sessão; enquanto roda, ela não entra em listas, totais nem estatísticas", () => {
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T16:30"));

    expect(listSessions(ctx())).toEqual([]);
    expect(getLibraryItem(ctx(), undertale).minutesPlayed).toBe(0);
    expect(getStats(ctx(), { today: "2026-11-19", streakMinMinutes: 30 }).todayMinutes).toBe(0);

    const stopped = stopTimer(ctx(), { note: "rota pacifista" });
    expect(stopped).toMatchObject({
      discarded: false,
      dayTotalMinutes: 90,
      gameTotalMinutes: 90,
      streak: { before: 0, current: 1 },
      session: {
        minutes: 90,
        playedOn: "2026-11-19",
        source: "timer",
        note: "rota pacifista",
        startedAt: "2026-11-19T18:00:00.000Z",
        endedAt: "2026-11-19T19:30:00.000Z",
      },
    });
    expect(getActiveSession(ctx())).toBeNull();
    expect(getLibraryItem(ctx(), undertale).minutesPlayed).toBe(90);
  });

  test("menos de 1 minuto é descartado (clique sem querer)", () => {
    startTimer(ctx(), { gameId: undertale });
    clock.set(new Date(clock.now().getTime() + 50_000));

    expect(stopTimer(ctx(), {})).toEqual({ discarded: true, gameName: "Undertale" });
    expect(getActiveSession(ctx())).toBeNull();
    expect(listSessions(ctx())).toEqual([]);
  });

  test("virada da meia-noite: a parte depois dela conta no dia seguinte", () => {
    clock.set(at("2026-11-18T23:30"));
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T00:45"));

    const stopped = stopTimer(ctx(), {});
    // Uma sessão só, no dia em que começou; 45 dos 75 min são do dia 19.
    expect(stopped).toMatchObject({
      session: { playedOn: "2026-11-18", minutes: 75, nextDayMinutes: 45 },
      dayTotalMinutes: 45, // o total do dia em que ela terminou
      streak: { before: 0, current: 2 }, // 30 min no dia 18 e 45 no 19: os dois contam
    });
    expect(getStats(ctx(), { today: "2026-11-19", streakMinMinutes: 30 })).toMatchObject({
      todayMinutes: 45,
      streak: { current: 2, currentStartedOn: "2026-11-18", todayCounts: true },
    });
    // No dia 18 foram só 30 min: com mínimo de 31, ele não conta e a ofensiva é só de hoje.
    expect(getStats(ctx(), { today: "2026-11-19", streakMinMinutes: 31 }).streak).toMatchObject({
      current: 1,
      currentStartedOn: "2026-11-19",
    });
  });

  test("virada curta: 23:50–00:20 dá 10 min num dia e 20 no outro", () => {
    clock.set(at("2026-11-18T23:50"));
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T00:20"));

    expect(stopTimer(ctx(), {})).toMatchObject({ session: { minutes: 30, nextDayMinutes: 20 } });
    // Divisão literal: nenhum dos dois dias chega aos 30 min da ofensiva.
    expect(getStats(ctx(), { today: "2026-11-19", streakMinMinutes: 30 }).streak.current).toBe(0);
  });

  test("começar à meia-noite em ponto não reparte nada", () => {
    clock.set(at("2026-11-19T00:00"));
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T01:00"));

    expect(stopTimer(ctx(), {})).toMatchObject({
      session: { playedOn: "2026-11-19", minutes: 60, nextDayMinutes: 0 },
    });
  });

  test("esqueceu ligado: informa o horário em que parou (pode ser no dia seguinte)", () => {
    clock.set(at("2026-11-18T20:00"));
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T15:00")); // 19h depois

    expect(stopTimer(ctx(), { endTime: "22:30" })).toMatchObject({ session: { minutes: 150 } });

    startTimer(ctx(), { gameId: undertale }); // 15:00 do dia 19
    clock.set(at("2026-11-19T16:00"));
    // 01:10 vem depois do início, então é na madrugada do dia 20: no futuro.
    expect(() => stopTimer(ctx(), { endTime: "01:10" })).toThrow(ValidationError);
  });

  test("mais de 24h sem informar o fim é recusado", () => {
    clock.set(at("2026-11-17T10:00"));
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T10:00"));

    expect(() => stopTimer(ctx(), {})).toThrow("ajuste o horário de fim");
    expect(getActiveSession(ctx())).not.toBeNull();
  });

  test("o limite de 24h vale para a parte da sessão em cada dia", () => {
    logSession(ctx(), { gameId: persona, minutes: 1400, playedOn: "2026-11-19" });
    clock.set(at("2026-11-18T23:00"));
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T01:00")); // 60 min no dia 19, que já tinha 1400

    expect(() => stopTimer(ctx(), {})).toThrow("em 2026-11-19, mais que 24h no dia");
  });

  test("o dia continua limitado a 24h somando registros manuais", () => {
    logSession(ctx(), { gameId: persona, minutes: 1400, playedOn: "2026-11-18" });
    clock.set(at("2026-11-18T20:00"));
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-18T21:00"));

    expect(() => stopTimer(ctx(), {})).toThrow("mais que 24h no dia");
  });
});

describe("um timer por vez", () => {
  test("mesmo jogo: nada muda", () => {
    const first = startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T15:10"));
    const again = startTimer(ctx(), { gameId: undertale });

    expect(again).toMatchObject({ alreadyRunning: true, active: { id: first.active!.id } });
  });

  test("outro jogo: pede confirmação, e com replaceActive encerra o atual e começa o novo", () => {
    startTimer(ctx(), { gameId: undertale });
    clock.set(at("2026-11-19T16:00"));

    expect(() => startTimer(ctx(), { gameId: persona })).toThrow(TimerActiveError);
    expect(() => startTimer(ctx(), { gameId: persona })).toThrow("Undertale desde 15:00");

    const switched = startTimer(ctx(), { gameId: persona, replaceActive: true });
    expect(switched.stopped).toMatchObject({ discarded: false, session: { minutes: 60 } });
    expect(switched.active).toMatchObject({ gameName: "Persona 5 Royal" });
  });

  test("cancelar descarta sem registrar; sem timer → 404", () => {
    startTimer(ctx(), { gameId: undertale });
    expect(cancelTimer(ctx()).gameName).toBe("Undertale");
    expect(listSessions(ctx())).toEqual([]);
    expect(() => cancelTimer(ctx())).toThrow(NotFoundError);
    expect(() => stopTimer(ctx(), {})).toThrow(NotFoundError);
  });
});

/** Sessão de timer de 1h, ontem das 20:00 às 21:00. */
function timerSession() {
  clock.set(at("2026-11-18T20:00"));
  startTimer(ctx(), { gameId: undertale });
  clock.set(at("2026-11-18T21:00"));
  const stopped = stopTimer(ctx(), {});
  if (stopped.discarded) throw new Error("descartada");
  clock.set(at("2026-11-19T15:00"));
  return stopped.session.id;
}

describe("editar sessão de timer", () => {
  test("corrigir início e fim recalcula a duração", () => {
    const id = timerSession();

    expect(updateSession(ctx(), id, { startTime: "19:30", endTime: "00:15" })).toMatchObject({
      playedOn: "2026-11-18",
      minutes: 285,
      nextDayMinutes: 15,
      startedAt: "2026-11-18T22:30:00.000Z",
      endedAt: "2026-11-19T03:15:00.000Z",
    });
    // Voltar para antes da meia-noite tira a parte do dia seguinte.
    expect(updateSession(ctx(), id, { endTime: "23:00" })).toMatchObject({
      minutes: 210,
      nextDayMinutes: 0,
    });
  });

  test("mudar só a duração move o fim; mudar o dia mantém horário e duração", () => {
    const id = timerSession();

    expect(updateSession(ctx(), id, { minutes: 90 })).toMatchObject({
      endedAt: "2026-11-19T00:30:00.000Z", // 21:30 local
    });
    expect(updateSession(ctx(), id, { playedOn: "2026-11-17" })).toMatchObject({
      playedOn: "2026-11-17",
      minutes: 90,
      startedAt: "2026-11-17T23:00:00.000Z",
    });
  });

  test("sessão manual não aceita horários", () => {
    const { session } = logSession(ctx(), { gameId: undertale, minutes: 30 });
    expect(() => updateSession(ctx(), session.id, { startTime: "10:00" })).toThrow(ValidationError);
  });
});

describe("fila offline: horários e alvos explícitos", () => {
  const A = "1f0e2d3c-4b5a-4968-8776-655443322110";
  const B = "2a1b3c4d-5e6f-4a0b-9c1d-2e3f4a5b6c7d";

  test("start no passado conta no dia em que começou; no futuro é recusado", () => {
    const result = startTimer(ctx(), { gameId: undertale, startedAt: iso("2026-11-18T23:30") });
    expect(result.active).toMatchObject({
      playedOn: "2026-11-18",
      startedAt: "2026-11-19T02:30:00.000Z",
    });

    cancelTimer(ctx());
    expect(() =>
      startTimer(ctx(), { gameId: undertale, startedAt: iso("2026-11-19T15:05") }),
    ).toThrow(ValidationError);
  });

  test("start + stop offline reenviados não duplicam", () => {
    const replay = () => {
      startTimer(ctx(), { gameId: undertale, startedAt: iso("2026-11-19T13:00"), clientId: A });
      return stopTimer(ctx(), { target: { clientId: A }, endedAt: iso("2026-11-19T13:45") });
    };

    const first = replay();
    expect(first).toMatchObject({ discarded: false, session: { minutes: 45, source: "timer" } });
    expect(!first.discarded && first.alreadySaved).toBeUndefined();

    const again = replay();
    expect(again).toMatchObject({ discarded: false, alreadySaved: true, session: { minutes: 45 } });
    expect(listSessions(ctx())).toHaveLength(1);
    expect(getActiveSession(ctx())).toBeNull();
  });

  test("reenviar só o start devolve o timer que já está rodando", () => {
    const first = startTimer(ctx(), { gameId: undertale, clientId: A });
    const again = startTimer(ctx(), { gameId: undertale, clientId: A });
    expect(again).toMatchObject({ alreadySaved: true, active: { id: first.active!.id } });
  });

  test("mesmo jogo já rodando (outro aparelho): adota o clientId para o stop achar", () => {
    const running = startTimer(ctx(), { gameId: undertale }); // 15:00
    clock.set(at("2026-11-19T16:00"));
    startTimer(ctx(), { gameId: undertale, startedAt: iso("2026-11-19T15:20"), clientId: A });

    const stopped = stopTimer(ctx(), { target: { clientId: A }, endedAt: iso("2026-11-19T15:50") });
    expect(stopped).toMatchObject({ session: { id: running.active!.id, minutes: 50 } });
  });

  test("trocar de jogo offline encerra o anterior no instante do novo início", () => {
    startTimer(ctx(), { gameId: undertale }); // 15:00
    clock.set(at("2026-11-19T17:00"));

    const switched = startTimer(ctx(), {
      gameId: persona,
      replaceActive: true,
      startedAt: iso("2026-11-19T16:30"),
      clientId: B,
    });
    expect(switched.stopped).toMatchObject({ discarded: false, session: { minutes: 90 } });
    expect(switched.active).toMatchObject({ gameName: "Persona 5 Royal" });
  });

  test("conflito: o timer de outro aparelho começou depois do start offline", () => {
    startTimer(ctx(), { gameId: undertale }); // 15:00
    clock.set(at("2026-11-19T17:00"));

    expect(() =>
      startTimer(ctx(), {
        gameId: persona,
        replaceActive: true,
        startedAt: iso("2026-11-19T14:00"),
      }),
    ).toThrow("Undertale começou às 15:00");
    expect(getActiveSession(ctx())).toMatchObject({ gameName: "Undertale" });
  });

  test("stop com endedAt: menos de 1 minuto descarta; no futuro é recusado", () => {
    startTimer(ctx(), { gameId: undertale }); // 15:00
    clock.set(at("2026-11-19T16:00"));
    expect(() => stopTimer(ctx(), { endedAt: iso("2026-11-19T16:30") })).toThrow(ValidationError);
    expect(stopTimer(ctx(), { endedAt: "2026-11-19T18:00:30.000Z" })).toMatchObject({
      discarded: true,
    });
  });

  test("alvos que não existem mais dão 404; cancelar só o timer apontado", () => {
    expect(() => stopTimer(ctx(), { target: { clientId: A } })).toThrow(NotFoundError);
    expect(() => stopTimer(ctx(), { target: { id: 999 } })).toThrow(NotFoundError);

    startTimer(ctx(), { gameId: undertale, clientId: A });
    expect(() => cancelTimer(ctx(), { clientId: B })).toThrow(NotFoundError);
    expect(cancelTimer(ctx(), { clientId: A }).gameName).toBe("Undertale");
    // Reenviar o cancel: o timer não existe mais.
    expect(() => cancelTimer(ctx(), { clientId: A })).toThrow(NotFoundError);
  });

  test("cancelar um timer que já foi parado não apaga a sessão gravada", () => {
    startTimer(ctx(), { gameId: undertale, clientId: A });
    clock.set(at("2026-11-19T16:00"));
    stopTimer(ctx(), {});
    startTimer(ctx(), { gameId: persona });

    expect(() => cancelTimer(ctx(), { clientId: A })).toThrow(NotFoundError);
    expect(listSessions(ctx())).toHaveLength(1);
    expect(getActiveSession(ctx())).toMatchObject({ gameName: "Persona 5 Royal" });
  });
});
