import { beforeEach, describe, expect, test } from "bun:test";
import { sortProfileRows } from "@shared/profile";
import {
  createFakeIgdb,
  createTestContext,
  fakeIgdbGame,
  rateGut,
  TEST_TODAY,
} from "@tests/helpers/server";
import { markCompleted } from "@server/services/completions";
import type { ServiceContext } from "@server/services/infra/context";
import { addToLibrary, updateLibraryEntry } from "@server/services/library";
import { getProfile } from "@server/services/profile";
import { logSession } from "@server/services/sessions";

const sandfall = {
  igdbId: 1,
  name: "Sandfall Interactive",
  parentIgdbId: null,
  developer: true,
  publisher: false,
};
const kepler = {
  igdbId: 2,
  name: "Kepler Interactive",
  parentIgdbId: null,
  developer: false,
  publisher: true,
};
const mihoyo = {
  igdbId: 15932,
  name: "miHoYo",
  parentIgdbId: null,
  developer: true,
  publisher: true,
};
const hoyoverse = {
  igdbId: 41907,
  name: "HoYoverse",
  parentIgdbId: 15932,
  developer: true,
  publisher: true,
};
const cognosphere = {
  igdbId: 40242,
  name: "Cognosphere",
  parentIgdbId: 15932,
  developer: true,
  publisher: true,
};
const supergiant = {
  igdbId: 3,
  name: "Supergiant Games",
  parentIgdbId: null,
  developer: true,
  publisher: true,
};

const igdb = createFakeIgdb([
  fakeIgdbGame({
    igdbId: 305152,
    name: "Clair Obscur: Expedition 33",
    genres: ["Role-playing (RPG)"],
    themes: ["Fantasy"],
    companies: [sandfall, kepler],
    collections: [],
    franchises: [],
  }),
  fakeIgdbGame({
    igdbId: 113112,
    name: "Hades",
    genres: ["Role-playing (RPG)", "Indie"],
    themes: ["Action"],
    companies: [supergiant],
    // As séries (collections) não entram no perfil.
    collections: [
      { igdbId: 50, name: "Hades" },
      { igdbId: 51, name: "Hades: Edições" },
    ],
    // Nas franquias, junta os nomes (o mais curto não é necessariamente o mais amplo).
    franchises: [
      { igdbId: 60, name: "Mitologia grega" },
      { igdbId: 61, name: "Supergiant" },
    ],
  }),
  fakeIgdbGame({
    igdbId: 228525,
    name: "Hades II",
    genres: ["Indie"],
    themes: ["Action"],
    companies: [supergiant],
    collections: [
      { igdbId: 51, name: "Hades: Edições" },
      { igdbId: 50, name: "Hades" },
    ],
    franchises: [],
  }),
  fakeIgdbGame({ igdbId: 999, name: "Desejo intocado", companies: [kepler] }),
  // O IGDB credita a miHoYo e duas filhas dela no mesmo jogo; a HoYoverse aparece sozinha noutro.
  fakeIgdbGame({
    igdbId: 119277,
    name: "Genshin Impact",
    companies: [hoyoverse, cognosphere, mihoyo],
    collections: [],
    franchises: [],
  }),
  fakeIgdbGame({
    igdbId: 176469,
    name: "Honkai: Star Rail",
    companies: [hoyoverse],
    collections: [],
    franchises: [],
  }),
]);

let ctx: ServiceContext;
const ids: Record<string, number> = {};

beforeEach(async () => {
  ctx = createTestContext();
  ids.e33 = (await addToLibrary(ctx, igdb, { igdbId: 305152, status: "playing" })).gameId;
  ids.hades = (await addToLibrary(ctx, igdb, { igdbId: 113112, status: "playing" })).gameId;
  ids.hades2 = (await addToLibrary(ctx, igdb, { igdbId: 228525, status: "playing" })).gameId;
  await addToLibrary(ctx, igdb, { igdbId: 999, status: "wishlist" });

  logSession(ctx, { gameId: ids.e33, minutes: 600, playedOn: TEST_TODAY });
  logSession(ctx, { gameId: ids.hades, minutes: 300, playedOn: TEST_TODAY });
  logSession(ctx, { gameId: ids.hades2, minutes: 200, playedOn: TEST_TODAY });
  markCompleted(ctx, ids.hades, { type: "main" });
  updateLibraryEntry(ctx, ids.e33, { platformPlayed: "PC" });
  rateGut(ctx, ids.e33, 10);
  rateGut(ctx, ids.hades, 8);
  rateGut(ctx, ids.hades2, 9);
});

describe("getProfile", () => {
  test("só as desenvolvedoras (publishers ficam de fora); desejo intocado também", () => {
    const profile = getProfile(ctx, ctx);

    expect(profile.gamesCounted).toBe(3);
    expect(profile.totalMinutes).toBe(1100);
    // Kepler só publicou: não aparece, e o desejo intocado não soma.
    expect(profile.developers.map((r) => [r.name, r.minutes, r.games])).toEqual([
      ["Sandfall Interactive", 600, 1],
      ["Supergiant Games", 500, 2],
    ]);
    expect(profile).not.toHaveProperty("publishers");
  });

  test("subsidiária creditada junto com a mãe no mesmo jogo não vira outra linha", async () => {
    const genshin = (await addToLibrary(ctx, igdb, { igdbId: 119277, status: "playing" })).gameId;
    const starRail = (await addToLibrary(ctx, igdb, { igdbId: 176469, status: "playing" })).gameId;
    // Noutro dia: o dia de teste já tem 1100 min e a sessão não passa das 24h.
    logSession(ctx, { gameId: genshin, minutes: 900, playedOn: "2026-11-18" });
    logSession(ctx, { gameId: starRail, minutes: 100, playedOn: "2026-11-18" });

    const { developers } = getProfile(ctx, ctx);

    // Genshin só para a miHoYo; Star Rail, sem a mãe creditada, fica com a HoYoverse.
    expect(developers.map((r) => [r.name, r.minutes, r.games])).toEqual([
      ["miHoYo", 900, 1],
      ["Sandfall Interactive", 600, 1],
      ["Supergiant Games", 500, 2],
      ["HoYoverse", 100, 1],
    ]);
  });

  test("franquias (sem as séries), gêneros e plataformas com zerados, nota média e capas", () => {
    const profile = getProfile(ctx, ctx);

    // Franquias aninhadas com os mesmos jogos viram uma linha, com os nomes juntos.
    expect(profile.franchises).toEqual([
      expect.objectContaining({
        name: "Supergiant · Mitologia grega",
        minutes: 300,
        games: 1,
        finished: 1,
        avgRating: 8,
        ratedGames: 1,
      }),
    ]);
    expect(profile.franchises[0]!.topGames.map((g) => g.name)).toEqual(["Hades"]);
    expect(profile).not.toHaveProperty("series");
    expect(profile.genres.map((r) => [r.name, r.minutes])).toEqual([
      ["Role-playing (RPG)", 900],
      ["Indie", 500],
    ]);
    expect(profile).not.toHaveProperty("themes");
    expect(profile).not.toHaveProperty("perspectives");
    expect(profile.platforms.map((r) => r.name)).toEqual(["PC"]);
  });
});

describe("personalidade", () => {
  test("sai da biblioteca: jogos longos, o jogo do coração e as horas em indies", () => {
    const { personality } = getProfile(ctx, ctx);
    const facts = Object.fromEntries(
      [personality.main!, ...personality.traits].map((t) => [t.id, t.fact]),
    );

    // Os jogos do fake duram 40h+ (história + extras): a maior força é a das longas jornadas.
    expect(personality.main?.id).toBe("epic");
    // Expedition 33 tem 600 dos 1100 minutos; Hades e Hades II (indies), 500.
    expect(facts.loyal).toBe("55% de todas as horas em Clair Obscur: Expedition 33.");
    expect(facts.authentic).toBe("45% das horas em jogos independentes.");
  });

  test("biblioteca sem nada jogado: sem personalidade", () => {
    const empty = createTestContext();
    expect(getProfile(empty, empty).personality).toEqual({ main: null, traits: [] });
  });
});

describe("sortProfileRows", () => {
  test("por nota exige 2 jogos com nota; por zerados, só quem zerou", () => {
    const { developers } = getProfile(ctx, ctx);

    // Sandfall tem nota 10, mas num jogo só: não entra na ordem por nota.
    expect(sortProfileRows(developers, "rating").map((r) => r.name)).toEqual(["Supergiant Games"]);
    expect(sortProfileRows(developers, "finished").map((r) => r.name)).toEqual([
      "Supergiant Games",
    ]);
    expect(sortProfileRows(developers, "minutes").map((r) => r.name)).toEqual([
      "Sandfall Interactive",
      "Supergiant Games",
    ]);
  });
});
