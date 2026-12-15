import { describe, expect, test } from "bun:test";
import type { PlaySessionItem } from "@shared/sessions";
import { gamesOnDay } from "@/features/stats/day-games";

let nextId = 1;
function session(overrides: Partial<PlaySessionItem>): PlaySessionItem {
  return {
    id: nextId++,
    gameId: 10,
    gameName: "Ocarina of Time",
    igdbId: 1029,
    coverImageId: null,
    playedOn: "2026-12-14",
    minutes: 60,
    nextDayMinutes: 0,
    startedAt: null,
    endedAt: null,
    note: null,
    source: "timer",
    platform: null,
    createdAt: "2026-12-14T12:00:00.000Z",
    updatedAt: "2026-12-14T12:00:00.000Z",
    ...overrides,
  };
}

const hades = { gameId: 20, gameName: "Hades", igdbId: 113112 };

describe("gamesOnDay", () => {
  test("soma as sessões por jogo e ordena pelo tempo no dia", () => {
    const day = gamesOnDay(
      [
        session({ minutes: 30, startedAt: "2026-12-14T20:00:00.000Z" }),
        session({ ...hades, minutes: 90 }),
        session({ minutes: 45, startedAt: "2026-12-14T15:00:00.000Z", note: "No templo" }),
      ],
      "2026-12-14",
    );

    expect(day.totalMinutes).toBe(165);
    expect(day.games.map((g) => [g.gameName, g.minutes, g.sessions.length])).toEqual([
      ["Hades", 90, 1],
      ["Ocarina of Time", 75, 2],
    ]);
    // Sessões da primeira para a última; a nota é a da última que tem nota.
    expect(day.games[1]?.sessions.map((s) => s.minutes)).toEqual([45, 30]);
    expect(day.games[1]?.note).toBe("No templo");
  });

  test("da sessão que passou da meia-noite entra só a parte do dia", () => {
    const crossing = session({ playedOn: "2026-12-13", minutes: 130, nextDayMinutes: 120 });

    expect(gamesOnDay([crossing], "2026-12-14").games[0]?.minutes).toBe(120);
    expect(gamesOnDay([crossing], "2026-12-13").games[0]?.minutes).toBe(10);
  });

  test("sessão que não tocou o dia fica de fora", () => {
    const day = gamesOnDay([session({ playedOn: "2026-12-13" })], "2026-12-14");
    expect(day).toEqual({ games: [], totalMinutes: 0 });
  });
});
