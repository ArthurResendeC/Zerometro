import { describe, expect, test } from "bun:test";
import {
  cleanName,
  durationToMinutes,
  earnedOf,
  groupByConcept,
  normalizeName,
  platformOf,
  type PsnPlayedTitle,
  serviceToPurchase,
  suggestedStatus,
  toFetchedSet,
} from "@server/services/psn/map";

function played(overrides: Partial<PsnPlayedTitle>): PsnPlayedTitle {
  return {
    titleId: "CUSA01800_00",
    name: "Tom Clancy's Rainbow Six Siege",
    category: "ps4_game",
    service: "none_purchased",
    playCount: 1,
    firstPlayedDateTime: "2020-01-01T00:00:00Z",
    lastPlayedDateTime: "2024-01-01T00:00:00Z",
    playDuration: "PT10H",
    concept: { id: 203897 },
    ...overrides,
  };
}

test("durationToMinutes", () => {
  expect(durationToMinutes("PT228H56M33S")).toBe(13736);
  expect(durationToMinutes("P1DT2H")).toBe(1560);
  expect(durationToMinutes("PT45S")).toBe(0);
  expect(durationToMinutes("lixo")).toBe(0);
});

test("platformOf: pela categoria, senão pelo prefixo do titleId", () => {
  expect(platformOf({ category: "ps5_native_game", titleId: "PPSA01" })).toBe("PS5");
  expect(platformOf({ category: "ps4_game", titleId: "CUSA01" })).toBe("PS4");
  expect(platformOf({ category: "unknown", titleId: "PPSA02" })).toBe("PS5");
  expect(platformOf({ category: "unknown", titleId: "CUSA02" })).toBe("PS4");
  expect(platformOf({ category: "pspc_game", titleId: "X" })).toBe("PC");
  expect(platformOf({ category: "unknown", titleId: "NPUB1" })).toBeNull();
});

describe("groupByConcept", () => {
  test("junta as versões do mesmo jogo, soma o tempo e tira os apps", () => {
    const games = groupByConcept([
      played({ titleId: "CUSA01800_00", playDuration: "PT920H", service: "ps_plus" }),
      played({
        titleId: "PPSA01234_00",
        category: "unknown",
        playDuration: "PT62H",
        lastPlayedDateTime: "2025-06-01T00:00:00Z",
      }),
      played({
        titleId: "CUSA01015_00",
        name: "YouTube",
        category: "ps4_videoservice_web_app",
        concept: { id: 205453 },
      }),
    ]);
    expect(games).toEqual([
      {
        conceptId: 203897,
        name: "Tom Clancy's Rainbow Six Siege",
        titleIds: ["CUSA01800_00", "PPSA01234_00"],
        minutes: 982 * 60,
        platform: "PS4", // a versão mais jogada
        service: "none_purchased", // comprou alguma versão
        firstPlayedAt: "2020-01-01T00:00:00Z",
        lastPlayedAt: "2025-06-01T00:00:00Z",
        imageUrl: null,
      },
    ]);
  });
});

test("nomes: limpa as pontas e compara sem ™, ® e sufixo de troféus", () => {
  expect(cleanName("Overcooked 2\n")).toBe("Overcooked 2");
  expect(normalizeName("ELDEN RING™")).toBe(normalizeName("Elden Ring"));
  expect(normalizeName("F1® 2019 Trophies")).toBe(normalizeName("F1 2019"));
  expect(normalizeName("Overcooked 2\n")).toBe(normalizeName("Overcooked 2"));
  expect(normalizeName("Pokémon")).toBe("pokemon");
});

test("serviceToPurchase", () => {
  expect(serviceToPurchase("ps_plus")).toEqual({ store: "PS Plus", subscription: true });
  expect(serviceToPurchase("none_purchased").store).toBe("PlayStation Store");
  expect(serviceToPurchase("none")).toEqual({ store: null, subscription: false });
});

test("toFetchedSet e earnedOf: troféus no formato das fontes, com raridade e datas", () => {
  const set = toFetchedSet(
    "NPWR14796_00",
    "Overcooked 2\n",
    "PS4",
    [
      { trophyId: 0, trophyHidden: false, trophyType: "platinum", trophyName: "Master Chef" },
      {
        trophyId: 1,
        trophyHidden: true,
        trophyType: "bronze",
        trophyDetail: "Segredo\n",
        trophyIconUrl: "https://image/1.png",
      },
    ],
    [
      { trophyId: 0, earned: false, trophyEarnedRate: "0.9" },
      { trophyId: 1, earned: true, earnedDateTime: "2024-01-02T03:04:05Z", trophyEarnedRate: "40" },
    ],
  );
  expect(set).toMatchObject({ source: "psn", externalId: "NPWR14796_00", title: "Overcooked 2" });
  expect(set.achievements).toEqual([
    {
      externalId: "0",
      title: "Master Chef",
      description: null,
      iconUrl: null,
      iconLockedUrl: null,
      rarity: 0.9,
      points: 300,
      hidden: false,
      sortOrder: 0,
    },
    {
      externalId: "1",
      title: "Troféu 1",
      description: "Segredo",
      iconUrl: "https://image/1.png",
      iconLockedUrl: null,
      rarity: 40,
      points: 15,
      hidden: true,
      sortOrder: 1,
    },
  ]);
  expect(
    earnedOf([
      { trophyId: 0, earned: false },
      { trophyId: 1, earned: true, earnedDateTime: "2024-01-02T03:04:05Z" },
    ]),
  ).toEqual([{ externalId: "1", at: "2024-01-02T03:04:05Z" }]);
});

test("suggestedStatus: platina/100% = zerado; senão pela última vez que jogou", () => {
  const now = new Date("2026-11-30T12:00:00Z");
  const counts = { bronze: 0, silver: 0, gold: 0, platinum: 0 };
  const recent = { lastPlayedAt: "2026-11-20T00:00:00Z", minutes: 60 };
  const old = { lastPlayedAt: "2026-03-01T00:00:00Z", minutes: 60 };
  const years = { lastPlayedAt: "2021-01-01T00:00:00Z", minutes: 60 };
  expect(suggestedStatus(recent, undefined, now)).toBe("playing");
  expect(suggestedStatus(old, undefined, now)).toBe("paused");
  expect(suggestedStatus({ ...old, minutes: 0 }, undefined, now)).toBe("backlog");
  // Parado há mais de um ano: arquivado (zerado continua zerado).
  expect(suggestedStatus(years, undefined, now)).toBe("archived");
  expect(
    suggestedStatus(old, { progress: 80, earnedTrophies: { ...counts, platinum: 1 } }, now),
  ).toBe("finished");
  expect(suggestedStatus(recent, { progress: 100, earnedTrophies: counts }, now)).toBe("finished");
});
