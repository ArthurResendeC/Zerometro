import { describe, expect, test } from "bun:test";
import type { PlaySessionItem } from "@shared/sessions";
import { buildSessionTimeline, clockTime, type SessionDay } from "@/features/game/session-days";

const SP = "America/Sao_Paulo";

let nextId = 1;
function session(overrides: Partial<PlaySessionItem>): PlaySessionItem {
  return {
    id: nextId++,
    gameId: 10,
    gameName: "Ocarina of Time",
    igdbId: 1029,
    coverImageId: null,
    playedOn: "2026-11-28",
    minutes: 60,
    nextDayMinutes: 0,
    startedAt: null,
    endedAt: null,
    note: null,
    source: "timer",
    platform: null,
    createdAt: "2026-11-28T00:00:00.000Z",
    updatedAt: "2026-11-28T00:00:00.000Z",
    ...overrides,
  };
}

const segments = (day: SessionDay) =>
  day.segments.map((s) => [s.session.id, s.start, s.end, s.fromPreviousDay, s.intoNextDay]);

describe("buildSessionTimeline", () => {
  test("a sessão que passou da meia-noite vira o fim de um dia e o começo do outro", () => {
    const crossing = session({
      minutes: 130,
      nextDayMinutes: 120,
      startedAt: "2026-11-29T02:50:00.000Z", // 23:50 em SP
      endedAt: "2026-11-29T05:00:00.000Z",
    });
    const steam = session({
      playedOn: "2026-11-29",
      minutes: 28,
      source: "steam",
      startedAt: "2026-11-29T07:05:00.000Z", // 04:05
      endedAt: "2026-11-29T07:33:00.000Z",
    });

    const [day29, day28] = buildSessionTimeline([steam, crossing], SP) as SessionDay[];
    expect(day29).toMatchObject({ day: "2026-11-29", minutes: 148 });
    expect(segments(day29!)).toEqual([
      [crossing.id, 0, 120, true, false],
      [steam.id, 245, 273, false, false],
    ]);
    expect(day28).toMatchObject({ day: "2026-11-28", minutes: 10 });
    expect(segments(day28!)).toEqual([[crossing.id, 1430, 1440, false, true]]);
  });

  test("sessões sem horário ficam à parte; dias sem jogar viram uma pausa", () => {
    const manual = session({ playedOn: "2026-11-20", minutes: 45, source: "manual" });
    const timed = session({
      playedOn: "2026-11-24",
      minutes: 30,
      startedAt: "2026-11-24T22:00:00.000Z", // 19:00
      endedAt: "2026-11-24T22:30:00.000Z",
    });

    expect(
      buildSessionTimeline([timed, manual], SP).map((row) =>
        row.kind === "gap" ? `${row.days} dias` : `${row.day} ${row.minutes}`,
      ),
    ).toEqual(["2026-11-24 30", "3 dias", "2026-11-20 45"]);
    const [, , day20] = buildSessionTimeline([timed, manual], SP) as SessionDay[];
    expect(day20?.untimed).toEqual([manual]);
  });

  test("só a parte do dia seguinte (o começo arredondou para 0 min): um pedaço só", () => {
    const late = session({
      minutes: 30,
      nextDayMinutes: 30,
      startedAt: "2026-11-29T02:59:50.000Z", // 23:59:50
      endedAt: "2026-11-29T03:29:50.000Z",
    });
    const rows = buildSessionTimeline([late], SP) as SessionDay[];
    expect(rows.map((r) => r.day)).toEqual(["2026-11-29"]);
    expect(segments(rows[0]!)).toEqual([[late.id, 0, 30, false, false]]);
  });
});

test("clockTime", () => {
  expect([0, 65, 1439, 1440].map(clockTime)).toEqual(["00:00", "01:05", "23:59", "24:00"]);
});
