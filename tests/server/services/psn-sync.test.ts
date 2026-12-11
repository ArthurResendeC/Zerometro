import { beforeEach, describe, expect, test } from "bun:test";
import { NotFoundError, PsnNotLinkedError } from "@server/errors";
import {
  createFakeIgdb,
  createTestCatalog,
  createTestClock,
  createTestContext,
  fakeIgdbGame,
  TEST_NOW,
} from "@tests/helpers/server";
import { listGameAchievements } from "@server/services/achievements";
import type { ServiceContext } from "@server/services/infra/context";
import {
  addToLibrary,
  getLibraryItem,
  listLibrary,
  updateLibraryEntry,
} from "@server/services/library";
import {
  getPsnProfile,
  getPsnSyncState,
  linkPsnProfile,
  unlinkPsnProfile,
} from "@server/services/psn/account";
import { importPsnGames, previewPsnImport } from "@server/services/psn/import";
import { type PsnSyncDeps, runPsnSync, runPsnSyncJob, syncPsn } from "@server/services/psn/sync";
import {
  createTestPsn,
  type FakePsnAccount,
  fakePlayed,
  fakePsnServer,
  fakeTrophySet,
  fakeTrophyTitle,
  SERVER_ONLINE_ID,
} from "@tests/helpers/psn";
import { listSessions } from "@server/services/sessions";

const ELDEN = fakeIgdbGame({ igdbId: 119133, name: "Elden Ring", steamAppId: 1245620 });
const P5R = fakeIgdbGame(); // Persona 5 Royal, 114283
const DEMONS = fakeIgdbGame({ igdbId: 1001, name: "Demon's Souls", steamAppId: null });
const FIFA = fakeIgdbGame({ igdbId: 1002, name: "FIFA 14", steamAppId: null });
const ELDEN_CONCEPT = 10000176;
const P5R_CONCEPT = 10001130;
const igdb = createFakeIgdb(
  [ELDEN, P5R, DEMONS, FIFA],
  {},
  {
    [ELDEN_CONCEPT]: ELDEN.igdbId,
    [P5R_CONCEPT]: P5R.igdbId,
  },
);

let ctx: ServiceContext;
let account: FakePsnAccount;
let server: ReturnType<typeof fakePsnServer>;
let deps: PsnSyncDeps;

/** O contexto `min` minutos depois de TEST_NOW. */
const at = (min: number): ServiceContext => ({
  ...ctx,
  now: new Date(TEST_NOW.getTime() + min * 60_000),
});

beforeEach(async () => {
  ctx = createTestContext();
  account = {
    accountId: "1000000000000000099",
    onlineId: "Amigo_PS",
    played: [
      fakePlayed({ minutes: 600 }),
      fakePlayed({
        titleId: "CUSA17416_00",
        name: "Persona 5 Royal",
        category: "ps4_game",
        concept: { id: P5R_CONCEPT },
        minutes: 6000,
        lastPlayedDateTime: "2024-03-01T00:00:00Z",
      }),
      fakePlayed({
        titleId: "CUSA01015_00",
        name: "YouTube",
        category: "ps4_videoservice_web_app",
        concept: { id: 1 },
        minutes: 9000,
      }),
      // O IGDB não conhece o concept: acha pelo nome.
      fakePlayed({
        titleId: "CUSA00001_00",
        name: "FIFA 14",
        category: "unknown",
        concept: { id: 2 },
        minutes: 120,
        lastPlayedDateTime: "2015-01-01T00:00:00Z",
      }),
    ],
    trophyTitles: [
      fakeTrophyTitle(),
      // PS3: só troféus, sem tempo de jogo.
      fakeTrophyTitle({
        npCommunicationId: "NPWR00001_00",
        npServiceName: "trophy",
        trophyTitleName: "Demon's Souls™ Trophies",
        trophyTitlePlatform: "PS3",
      }),
    ],
    titleLinks: { PPSA01234_00: "NPWR22810_00" },
    earned: {
      NPWR22810_00: [
        { trophyId: 0, earned: false, trophyEarnedRate: "8.5" },
        {
          trophyId: 1,
          earned: true,
          earnedDateTime: "2026-03-01T12:00:00Z",
          trophyEarnedRate: "90",
        },
        { trophyId: 2, earned: false, trophyEarnedRate: "40" },
      ],
      NPWR00001_00: [{ trophyId: 0, earned: true, earnedDateTime: "2010-05-05T05:00:00Z" }],
    },
  };
  server = fakePsnServer([account], {
    NPWR22810_00: fakeTrophySet(),
    NPWR00001_00: fakeTrophySet({
      name: "Demon's Souls",
      platform: "PS3",
      service: "trophy",
      trophies: [{ trophyId: 0, trophyHidden: false, trophyType: "gold", trophyName: "Ouro" }],
    }),
  });
  const psn = await createTestPsn(ctx.db, server);
  deps = { psn, igdb, catalog: createTestCatalog(ctx.db, createTestClock(), { psn }) };
});

const link = () => linkPsnProfile(ctx, deps.psn, { onlineId: "Amigo_PS" });
const add = async (igdbId: number) =>
  (await addToLibrary(ctx, igdb, { igdbId, status: "playing" })).gameId;
const earnedCalls = () => server.calls.filter((c) => c.includes("/npCommunicationIds/")).length;

describe("PSN ID", () => {
  test("liga pelo PSN ID (guarda o accountId); desconhecido é 404", async () => {
    await expect(linkPsnProfile(ctx, deps.psn, { onlineId: "ninguem" })).rejects.toThrow(
      NotFoundError,
    );
    await link();
    expect(getPsnProfile(ctx)).toMatchObject({
      accountId: account.accountId,
      onlineId: "Amigo_PS",
    });
    unlinkPsnProfile(ctx);
    expect(getPsnProfile(ctx)).toBeNull();
    await expect(syncPsn(ctx, deps)).rejects.toThrow(PsnNotLinkedError);
  });
});

describe("sincronizar", () => {
  test("horas de todas as versões, lista ligada pelo titleId, troféus com a data real", async () => {
    const elden = await add(ELDEN.igdbId);
    await link();
    const sync = await syncPsn(ctx, deps);

    expect(sync.games).toEqual([
      expect.objectContaining({ gameId: elden, minutes: 600, newUnlocks: 1, linkedSet: true }),
    ]);
    expect(getLibraryItem(ctx, elden).accounts).toEqual([
      expect.objectContaining({ source: "psn", minutes: 600, beforeMinutes: 600 }),
    ]);
    const [set] = listGameAchievements(ctx, deps.catalog, elden).sets;
    expect(set).toMatchObject({ source: "psn", externalId: "NPWR22810_00", unlocked: 1 });
    const trophies = set!.achievements;
    expect(trophies.find((t) => t.title === "Roundtable Hold")).toMatchObject({
      unlockedAt: "2026-03-01T12:00:00.000Z",
      rarity: 90,
    });
    expect(trophies.find((t) => t.title === "Elden Lord")?.rarity).toBe(8.5);
  });

  test("sem mudar a lista, não busca os troféus de novo; mudou, busca", async () => {
    await add(ELDEN.igdbId);
    await link();
    await syncPsn(ctx, deps);
    const before = earnedCalls();

    await syncPsn(at(30), deps);
    expect(earnedCalls()).toBe(before);

    account.trophyTitles[0] = fakeTrophyTitle({ lastUpdatedDateTime: "2026-11-19T19:00:00Z" });
    account.earned.NPWR22810_00![2] = {
      trophyId: 2,
      earned: true,
      earnedDateTime: "2026-11-19T19:00:00Z",
    };
    const sync = await syncPsn(at(60), deps);
    expect(sync.newUnlocks).toBe(1);
    expect(earnedCalls()).toBe(before + 1);
  });

  test("com as contas como fonte, o que cresceu na PSN vira sessão no PS5", async () => {
    const elden = await add(ELDEN.igdbId);
    await link();
    await syncPsn(ctx, deps);
    updateLibraryEntry(ctx, elden, { playtimeSource: "accounts" });
    expect(getLibraryItem(ctx, elden).minutesPlayed).toBe(600);

    account.played[0] = fakePlayed({
      minutes: 690,
      lastPlayedDateTime: "2026-11-19T19:30:00Z",
    });
    expect((await syncPsn(at(120), deps)).games[0]).toMatchObject({ sessionMinutes: 90 });
    expect(listSessions(ctx, { gameId: elden }).map((s) => [s.source, s.platform])).toEqual([
      ["psn", "PS5"],
    ]);
    expect(getLibraryItem(ctx, elden).minutesPlayed).toBe(690);
  });

  test("jogo só com troféus (PS3) acha a lista pelo nome", async () => {
    const demons = await add(DEMONS.igdbId);
    await link();
    await syncPsn(ctx, deps);
    expect(listGameAchievements(ctx, deps.catalog, demons).sets[0]).toMatchObject({
      externalId: "NPWR00001_00",
      unlocked: 1,
    });
    expect(getLibraryItem(ctx, demons).accounts).toEqual([]);
  });

  test("perfil privado: a rodada falha e a mensagem cita a conta do servidor", async () => {
    await add(ELDEN.igdbId);
    await link();
    account.private = true;
    const run = await runPsnSync(ctx, deps);
    expect(run.status).toBe("failed");
    expect(run.error).toContain(SERVER_ONLINE_ID);
    expect(getPsnSyncState(ctx)?.lastError?.message).toContain("Somente amigos");
  });

  test("job: roda para quem tem PSN ID e pula quem rodou há pouco", async () => {
    const elden = await add(ELDEN.igdbId);
    await link();
    const clock = { now: () => TEST_NOW, timeZone: ctx.timeZone };
    await runPsnSyncJob(ctx.db, clock, deps);
    expect(getLibraryItem(ctx, elden).accounts[0]?.minutes).toBe(600);
    const calls = server.calls.length;
    await runPsnSyncJob(ctx.db, clock, deps);
    expect(server.calls.length).toBe(calls);
  });
});

describe("importar", () => {
  test("prévia: fora da biblioteca, sem apps; acha pelo nome o que o IGDB não liga", async () => {
    await add(ELDEN.igdbId);
    await link();
    const preview = await previewPsnImport(ctx, deps);
    expect(preview.inLibrary).toBe(1);
    expect(preview.unmatched).toEqual([]);
    expect(
      preview.candidates.map((c) => [c.name, c.minutes, c.platform, c.suggestedStatus]),
    ).toEqual([
      ["Persona 5 Royal", 6000, "PS4", "archived"],
      ["FIFA 14", 120, "PS4", "archived"],
    ]);
  });

  test("entra com o tempo da PSN como antes; os desmarcados ficam ignorados", async () => {
    await link();
    const result = await importPsnGames(ctx, deps, {
      games: [{ conceptId: P5R_CONCEPT }],
      ignore: [2],
    });
    expect(result).toMatchObject({
      added: [{ name: "Persona 5 Royal", status: "archived" }],
      ignored: 1,
    });
    const p5r = listLibrary(ctx).find((g) => g.name === "Persona 5 Royal")!;
    expect(p5r).toMatchObject({
      playtimeSource: "accounts",
      minutesPlayed: 6000,
      platformPlayed: "PS4",
    });

    // De novo: já está; o ignorado vem marcado como tal.
    const again = await importPsnGames(ctx, deps, { games: [{ conceptId: P5R_CONCEPT }] });
    expect(again.skipped).toEqual([{ conceptId: P5R_CONCEPT, reason: "Já está na biblioteca" }]);
    const preview = await previewPsnImport(ctx, deps);
    expect(preview.candidates.find((c) => c.conceptId === 2)?.ignored).toBe(true);
  });

  test("importado como zerado: a conclusão entra sem data (não zerou hoje)", async () => {
    await link();
    await importPsnGames(ctx, deps, { games: [{ conceptId: P5R_CONCEPT, status: "finished" }] });
    const p5r = listLibrary(ctx).find((g) => g.name === "Persona 5 Royal")!;
    expect(p5r).toMatchObject({
      status: "finished",
      finishedAt: null,
      completion: { best: "main", count: 1, firstCompletedOn: null, lastCompletedOn: null },
    });
  });
});
