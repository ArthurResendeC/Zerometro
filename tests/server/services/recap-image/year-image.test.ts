import { describe, expect, test } from "bun:test";
import { yearRecapImageSlideIds } from "@shared/year-recap";
import { yearRecapSlides } from "@shared/year-recap-text";
import { NotFoundError } from "@server/errors";
import { createRecapImageRenderer, renderYearRecapImage } from "@server/services/recap-image";
import { markCompleted } from "@server/services/completions";
import { addToLibrary } from "@server/services/library";
import { logSession } from "@server/services/sessions";
import { setYearAward } from "@server/services/year-awards";
import { getYearRecap } from "@server/services/year-recap";
import { createFakeIgdb, createTestContext, fakeIgdbGame, rateGut } from "@tests/helpers/server";

/** Largura e altura do cabeçalho IHDR do PNG. */
function pngSize(png: Uint8Array) {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

const igdb = createFakeIgdb([
  fakeIgdbGame(),
  fakeIgdbGame({ igdbId: 12517, name: "Undertale", releaseYear: 2015, genres: ["Indie"] }),
]);

async function fullYear() {
  const ctx = createTestContext({ today: "2026-12-17", now: new Date("2026-12-17T18:00:00Z") });
  const persona = (await addToLibrary(ctx, igdb, { igdbId: 114283, status: "playing" })).gameId;
  const undertale = (await addToLibrary(ctx, igdb, { igdbId: 12517, status: "playing" })).gameId;
  for (let day = 1; day <= 9; day++) {
    logSession(ctx, { gameId: persona, minutes: 120, playedOn: `2026-0${day}-0${day}` });
  }
  logSession(ctx, { gameId: undertale, minutes: 300, playedOn: "2026-10-10" });
  markCompleted(ctx, undertale, { type: "main", date: "2026-10-11" });
  rateGut(ctx, undertale, 9);
  setYearAward(ctx, { year: 2026, gameId: undertale });
  return getYearRecap(ctx, { today: ctx.today, timeZone: ctx.timeZone, year: 2026 });
}

describe("imagem da retrospectiva", () => {
  test("a geral, em stories e paisagem, nos dois idiomas", async () => {
    const renderer = createRecapImageRenderer({ fetch: async () => new Response(null) });
    const recap = await fullYear();
    expect(pngSize(await renderer.renderYear(recap, "story"))).toEqual({
      width: 1080,
      height: 1920,
    });
    expect(pngSize(await renderer.renderYear(recap, "wide", undefined, "en"))).toEqual({
      width: 1920,
      height: 1080,
    });
  });

  test("cada slide que aparece vira imagem de stories", async () => {
    const renderer = createRecapImageRenderer({ fetch: async () => new Response(null) });
    const recap = await fullYear();
    const slides = yearRecapSlides(recap);
    const shown = yearRecapImageSlideIds.filter((id) => slides.includes(id));
    expect(shown.length).toBeGreaterThan(5);
    for (const slide of shown) {
      // oxlint-disable-next-line no-await-in-loop -- um de cada vez, como o servidor faz
      const png = await renderYearRecapImage(renderer, recap, { format: "story", slide });
      expect(pngSize(png)).toEqual({ width: 1080, height: 1920 });
    }
  });

  test("slide sem dados no ano não vira imagem", async () => {
    const renderer = createRecapImageRenderer({ fetch: async () => new Response(null) });
    const ctx = createTestContext({ today: "2026-12-17" });
    const empty = getYearRecap(ctx, { today: ctx.today, timeZone: ctx.timeZone, year: 2026 });
    expect(() =>
      renderYearRecapImage(renderer, empty, { format: "story", slide: "games" }),
    ).toThrow(NotFoundError);
    // A geral sai mesmo vazia.
    expect(pngSize(await renderer.renderYear(empty, "story"))).toEqual({
      width: 1080,
      height: 1920,
    });
  });
});
