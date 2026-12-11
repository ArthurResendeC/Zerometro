import { afterEach, describe, expect, test } from "bun:test";
import type { Recap } from "@shared/recap";
import { createIsolatedRecapImageRenderer } from "@server/services/recap-image/worker";

/** Sem capas nem tema: o processo filho não busca nada na rede. */
const recap: Recap = {
  period: "week",
  from: "2026-11-09",
  to: "2026-11-15",
  today: "2026-11-19",
  inProgress: false,
  previous: "2026-11-02",
  next: "2026-11-16",
  totalMinutes: 120,
  previousMinutes: 60,
  sessions: 2,
  playedDays: 2,
  daily: [0, 60, 0, 60, 0, 0, 0].map((minutes, i) => ({ date: `2026-11-${9 + i}`, minutes })),
  longestRun: 1,
  gamesPlayed: 1,
  topGames: [
    { gameId: 1, igdbId: 1, name: "Celeste", coverImageId: null, minutes: 120, sessions: 2 },
  ],
  topGenres: [],
  newGames: [],
  returningGames: [],
  bestDay: { date: "2026-11-10", minutes: 60 },
  longestSession: null,
  finished: [],
  finishedSummary: { games: 0, replays: 0, full: 0 },
  achievements: { unlocked: 0, games: 0, rarest: null },
  profile: { timedMinutes: 0, dayPart: "night", dayPartShare: 0, weekendShare: 0 },
};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

let renderer: ReturnType<typeof createIsolatedRecapImageRenderer> | undefined;
afterEach(() => renderer?.close());

describe("imagem do recap no processo filho", () => {
  test("desenha no processo filho e encerra quando ocioso; o próximo pedido cria outro", async () => {
    renderer = createIsolatedRecapImageRenderer({ idleMs: 50 });
    expect(renderer.alive).toBe(false);

    const [story, wide] = await Promise.all([
      renderer.render(recap, "story"),
      renderer.render(recap, "wide"),
    ]);
    expect(Array.from(story.subarray(0, 8))).toEqual(PNG_SIGNATURE);
    expect(Array.from(wide.subarray(0, 8))).toEqual(PNG_SIGNATURE);
    expect(renderer.alive).toBe(true);

    await Bun.sleep(150);
    expect(renderer.alive).toBe(false);

    const again = await renderer.render(recap, "story");
    expect(Array.from(again.subarray(0, 8))).toEqual(PNG_SIGNATURE);
  }, 30_000);

  test("o erro do renderer chega como rejeição", async () => {
    renderer = createIsolatedRecapImageRenderer({ idleMs: 50 });
    // Um slide que não existe quebra dentro do desenho, no filho.
    await expect(renderer.renderSlide(recap, "nao-existe" as never)).rejects.toThrow();
    expect(renderer.alive).toBe(true);
  }, 30_000);
});
