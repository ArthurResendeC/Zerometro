import { describe, expect, test } from "bun:test";
import { addDays } from "@shared/dates";
import {
  type ForecastHistory,
  forecastBacklog,
  forecastTarget,
  HABIT_DAYS,
  weekdayOf,
} from "@shared/forecast";
import { type LibraryItem, sortQueue } from "@shared/library";

const TODAY = "2026-11-30"; // segunda
const HOUR = 3600;

let nextId = 1;
// Só os campos que a previsão lê.
const item = (name: string, fields: Partial<LibraryItem> = {}) =>
  ({
    gameId: nextId++,
    igdbId: 0,
    name,
    coverImageId: null,
    status: "backlog",
    timeToBeat: null,
    completion: null,
    minutesPlayed: 0,
    progressGoal: "main",
    progressTargetMinutes: fields.timeToBeat?.mainSec ? fields.timeToBeat.mainSec / 60 : null,
    progressDone: false,
    lastPlayedOn: null,
    addedAt: "2026-01-01T00:00:00.000Z",
    queuePosition: null,
    ...fields,
  }) as LibraryItem;

const ttb = (mainHours: number, extraHours?: number, completeHours?: number) => ({
  mainSec: mainHours * HOUR,
  extraSec: extraHours ? extraHours * HOUR : null,
  completeSec: completeHours ? completeHours * HOUR : null,
});

/** Histórico de HABIT_DAYS dias até ontem; `perDay` diz os minutos de cada jogo no dia. */
function history(
  perDay: (day: string) => Record<number, number>,
  today: Record<number, number> = {},
): ForecastHistory {
  const from = addDays(TODAY, -HABIT_DAYS);
  const days: ForecastHistory["days"] = [];
  for (let i = 0; i < HABIT_DAYS; i++) {
    const day = addDays(from, i);
    for (const [gameId, minutes] of Object.entries(perDay(day))) {
      if (minutes > 0) days.push({ day, gameId: Number(gameId), minutes });
    }
  }
  for (const [gameId, minutes] of Object.entries(today)) {
    days.push({ day: TODAY, gameId: Number(gameId), minutes });
  }
  return { from, to: TODAY, firstPlayedOn: from, days };
}

const empty: ForecastHistory = { from: TODAY, to: TODAY, firstPlayedOn: null, days: [] };

describe("forecastTarget", () => {
  test("história do IGDB; meta em horas; conquistas valem o 100%", () => {
    expect(forecastTarget(item("A", { timeToBeat: ttb(10) }))).toEqual({
      kind: "ok",
      minutes: 600,
      source: "igdb",
    });
    expect(
      forecastTarget(item("B", { progressGoal: "hours", progressTargetMinutes: 1200 })),
    ).toEqual({ kind: "ok", minutes: 1200, source: "hours" });
    expect(
      forecastTarget(item("C", { progressGoal: "achievements", timeToBeat: ttb(10, 20, 40) })),
    ).toEqual({ kind: "ok", minutes: 2400, source: "igdb" });
  });

  test("sem tempo, meta cumprida ou sem barra", () => {
    expect(forecastTarget(item("A")).kind).toBe("unknown");
    expect(forecastTarget(item("B", { timeToBeat: ttb(10), progressDone: true })).kind).toBe(
      "done",
    );
    expect(forecastTarget(item("C", { progressGoal: "none" })).kind).toBe("unknown");
  });

  test("meta para todos: só a história, menos quem tem horas", () => {
    const full = item("A", { progressGoal: "full", timeToBeat: ttb(10, 20, 40) });
    expect(forecastTarget(full, "main")).toEqual({ kind: "ok", minutes: 600, source: "igdb" });
    const zerado = item("B", {
      progressGoal: "full",
      timeToBeat: ttb(10, 20, 40),
      completion: { best: "main", count: 1, firstCompletedOn: null, lastCompletedOn: null },
    });
    expect(forecastTarget(zerado, "main").kind).toBe("done");
    expect(forecastTarget(zerado, "extras")).toEqual({ kind: "ok", minutes: 1200, source: "igdb" });
    const hours = item("C", { progressGoal: "hours", progressTargetMinutes: 300 });
    expect(forecastTarget(hours, "main")).toEqual({ kind: "ok", minutes: 300, source: "hours" });
  });
});

describe("sortQueue", () => {
  test("posição escolhida primeiro; sem posição, pela ordem em que entrou", () => {
    const queue = sortQueue([
      item("Velho sem posição", { addedAt: "2025-01-01" }),
      item("Segundo", { queuePosition: 2 }),
      item("Jogando", { status: "playing" }),
      item("Novo sem posição", { addedAt: "2026-06-01" }),
      item("Primeiro", { queuePosition: 1 }),
    ]);
    expect(queue.map((i) => i.name)).toEqual([
      "Primeiro",
      "Segundo",
      "Velho sem posição",
      "Novo sem posição",
    ]);
  });
});

describe("forecastBacklog", () => {
  test("hábito por dia da semana e o peso do fim de semana", () => {
    const a = item("A", { status: "playing", timeToBeat: ttb(10) });
    const result = forecastBacklog(
      [a],
      history((day) => ({ [a.gameId]: weekdayOf(day) >= 5 ? 180 : 60 })),
      { today: TODAY },
    );
    expect(result.habit.days).toBe(HABIT_DAYS);
    expect(result.habit.perWeekday).toEqual([60, 60, 60, 60, 60, 180, 180]);
    expect(result.habit.weekendWeight).toBe(3);
    expect(result.habit.sparse).toBe(false);
  });

  test("no ritmo: total ÷ minutos por dia, hoje contando como o primeiro dia", () => {
    const a = item("A", { status: "playing", timeToBeat: ttb(10) });
    const result = forecastBacklog(
      [a],
      history(() => ({ [a.gameId]: 60 })),
      { today: TODAY },
    );
    expect(result.totalRemainingMinutes).toBe(600);
    expect(result.finish).toEqual({ on: addDays(TODAY, 9), days: 10 });
    expect(result.games[0]!.finishOn).toBe(addDays(TODAY, 9));
  });

  test("o já jogado hoje sai do dia de hoje", () => {
    const a = item("A", { status: "playing", timeToBeat: ttb(2), minutesPlayed: 60 });
    // 120 - 60 jogados = 60 faltando; hoje já foram os 60 do hábito: termina amanhã.
    const result = forecastBacklog(
      [a],
      history(() => ({ [a.gameId]: 60 }), { [a.gameId]: 60 }),
      {
        today: TODAY,
      },
    );
    expect(result.finish).toEqual({ on: addDays(TODAY, 1), days: 2 });
  });

  test("vários ao mesmo tempo: cada um na sua fatia; a data final não depende da divisão", () => {
    const a = item("A", { status: "playing", timeToBeat: ttb(5) });
    const b = item("B", { status: "playing", timeToBeat: ttb(5) });
    const result = forecastBacklog(
      [a, b],
      history(() => ({ [a.gameId]: 75, [b.gameId]: 25 })),
      { today: TODAY },
    );
    // A recebe 75/dia (300 em 4 dias); B, 25/dia e depois os 100: 600 ÷ 100 = 6 dias.
    expect(result.games.map((g) => [g.name, g.finishOn])).toEqual([
      ["A", addDays(TODAY, 3)],
      ["B", addDays(TODAY, 5)],
    ]);
    expect(result.finish.days).toBe(6);
  });

  test("a fila entra quando um em andamento termina, na ordem escolhida", () => {
    const a = item("A", { status: "playing", timeToBeat: ttb(1) });
    const segundo = item("Segundo", { timeToBeat: ttb(1), queuePosition: 2 });
    const primeiro = item("Primeiro", { timeToBeat: ttb(1), queuePosition: 1 });
    const result = forecastBacklog(
      [a, segundo, primeiro],
      history(() => ({ [a.gameId]: 60 })),
      { today: TODAY },
    );
    expect(result.games.map((g) => [g.name, g.queueRank, g.startOn, g.finishOn])).toEqual([
      ["A", null, null, TODAY],
      // O A usa o dia inteiro de hoje: o Primeiro começa amanhã, no primeiro tempo livre.
      ["Primeiro", 1, addDays(TODAY, 1), addDays(TODAY, 1)],
      ["Segundo", 2, addDays(TODAY, 2), addDays(TODAY, 2)],
    ]);
  });

  test("Sem fim sai do ritmo, com quanto seria sem ele", () => {
    const a = item("A", { status: "playing", timeToBeat: ttb(10) });
    const mp = item("Multiplayer", { status: "endless" });
    const result = forecastBacklog(
      [a, mp],
      history(() => ({ [a.gameId]: 60, [mp.gameId]: 60 })),
      { today: TODAY },
    );
    expect(result.habit.dailyAverage).toBe(60);
    expect(result.endless.map((e) => [e.name, e.minutesPerDay])).toEqual([["Multiplayer", 60]]);
    expect(result.finish.days).toBe(10);
    expect(result.withoutEndless?.days).toBe(5);
  });

  test("sem estimativa, tirados da conta, já cumpridos e fora dos status", () => {
    const tirado = item("Tirado", { status: "playing", timeToBeat: ttb(10) });
    const result = forecastBacklog(
      [
        item("Sem tempo", { status: "playing" }),
        tirado,
        item("Cumprido", { status: "playing", timeToBeat: ttb(10), progressDone: true }),
        item("Pausado", { status: "paused", timeToBeat: ttb(10) }),
        item("Fica", { timeToBeat: ttb(10) }),
      ],
      empty,
      { today: TODAY, exclude: [tirado.gameId] },
    );
    expect(result.games.map((g) => g.name)).toEqual(["Fica"]);
    expect(result.unknown.map((g) => g.name)).toEqual(["Sem tempo"]);
    expect(result.excluded.map((g) => g.name)).toEqual(["Tirado"]);
  });

  test("pausados entram depois da fila, se escolhidos", () => {
    const result = forecastBacklog(
      [
        item("Pausado", { status: "paused", timeToBeat: ttb(1) }),
        item("Próximo", { timeToBeat: ttb(1) }),
      ],
      empty,
      { today: TODAY, statuses: ["backlog", "paused"] },
    );
    expect(result.games.map((g) => g.name)).toEqual(["Próximo", "Pausado"]);
  });

  test("passou do tempo estimado sem zerar: conta um resto mínimo", () => {
    const result = forecastBacklog(
      [item("A", { status: "playing", timeToBeat: ttb(20), minutesPlayed: 1500 })],
      empty,
      { today: TODAY },
    );
    expect(result.games[0]).toMatchObject({ remainingMinutes: 120, overtime: true });
  });

  test("sem histórico: sem data, e o plano sem comparação", () => {
    const result = forecastBacklog([item("A", { status: "playing", timeToBeat: ttb(10) })], empty, {
      today: TODAY,
      deadline: addDays(TODAY, 9),
    });
    expect(result.finish).toEqual({ on: null, days: null });
    expect(result.plan).toMatchObject({ intensity: null, weekdayMinutes: 60, level: "puxado" });
  });

  test("faixa: a semana boa termina antes, a fraca depois", () => {
    const a = item("A", { status: "playing", timeToBeat: ttb(100) });
    // Semanas alternando 30 e 90 por dia.
    const result = forecastBacklog(
      [a],
      history((day) => ({
        [a.gameId]:
          Math.floor((Date.parse(day) - Date.parse(TODAY)) / (7 * 86_400_000)) % 2 ? 30 : 90,
      })),
      { today: TODAY },
    );
    expect(result.optimistic.days!).toBeLessThan(result.finish.days!);
    expect(result.pessimistic.days!).toBeGreaterThan(result.finish.days!);
  });
});

describe("plano com prazo", () => {
  const a = item("A", { status: "playing", timeToBeat: ttb(40) });
  const b = item("B", { timeToBeat: ttb(20) });
  const hist = history(() => ({ [a.gameId]: 60 }));

  test("60h em 15 dias, fim de semana valendo 2: ~3h10 nos dias úteis e ~6h20 no sábado e domingo", () => {
    const { plan } = forecastBacklog([a, b], hist, {
      today: TODAY,
      deadline: addDays(TODAY, 14),
      weekendWeight: 2,
    });
    expect(plan).toMatchObject({ days: 15, weekdays: 11, weekendDays: 4, weekendWeight: 2 });
    expect(plan!.weekdayMinutes).toBeCloseTo(3600 / 19);
    expect(plan!.weekendMinutes).toBeCloseTo(7200 / 19);
    expect(plan!.perWeekday[5]).toBeCloseTo(7200 / 19);
    expect(plan!.habitMinutes).toBe(900);
    expect(plan!.intensity).toBe(4);
    expect(plan!.level).toBe("puxado");
    expect(plan!.weekendWeightFromHabit).toBe(false);
    expect(plan!.fitsByHabit).toEqual([]);
  });

  test("sem peso escolhido, vale o do histórico; prazo folgado cabe no ritmo", () => {
    const { plan } = forecastBacklog([a, b], hist, {
      today: TODAY,
      deadline: addDays(TODAY, 89),
    });
    expect(plan).toMatchObject({ weekendWeight: 1, weekendWeightFromHabit: true });
    expect(plan!.level).toBe("no_ritmo");
    expect(plan!.fitsByHabit).toEqual([a.gameId, b.gameId]);
  });

  test("um pouco acima do ritmo: acelerar; no ritmo, só o primeiro termina até o prazo", () => {
    // 3600 min em 50 dias de 60 min (3000): 1,2× o ritmo. A termina no dia 40, B no 60.
    const { plan } = forecastBacklog([a, b], hist, { today: TODAY, deadline: addDays(TODAY, 49) });
    expect(plan!.intensity).toBeCloseTo(1.2);
    expect(plan!.level).toBe("acelerar");
    expect(plan!.fitsByHabit).toEqual([a.gameId]);
  });

  test("acima do limite por dia: não é realista", () => {
    const { plan } = forecastBacklog([a, b], hist, { today: TODAY, deadline: addDays(TODAY, 2) });
    expect(plan!.level).toBe("inviavel");
  });
});
