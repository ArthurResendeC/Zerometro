import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { createTestDb, type Db } from "@server/db/client";
import {
  achievementSets,
  achievementUnlocks,
  achievements,
  libraryEntries,
  user,
  userAchievementSets,
} from "@server/db/schema";
import { NotFoundError } from "@server/errors";
import { createFakeIgdb, createTestContext, fakeIgdbGame, TEST_TODAY } from "@tests/helpers/server";
import { markCompleted } from "@server/services/completions";
import type { ServiceContext } from "@server/services/infra/context";
import {
  getGameInGroup,
  getLeaderboard,
  getMemberGamerProfile,
  getMemberProfile,
  getMemberStats,
  groupPeriodRange,
} from "@server/services/group";
import { updateInstanceSettings } from "@server/services/instance-settings";
import { addToLibrary } from "@server/services/library";
import { logSession } from "@server/services/sessions";
import { updateSettings } from "@server/services/settings";
import { setYearAward } from "@server/services/year-awards";
import { startTimer } from "@server/services/timer";

// TEST_TODAY é 2026-11-19 (quinta-feira).
const igdb = createFakeIgdb([
  fakeIgdbGame(),
  fakeIgdbGame({ igdbId: 12517, name: "Undertale", timeToBeat: null }),
]);
let db: Db;
let ana: ServiceContext;
let bia: ServiceContext;
let gameId: number;

function member(id: string, handle: string): ServiceContext {
  const ctx = createTestContext({ db, userId: id });
  db.update(user).set({ handle, name: handle.toUpperCase() }).where(eq(user.id, id)).run();
  return ctx;
}

beforeEach(async () => {
  db = createTestDb();
  ana = member("u-ana", "ana");
  bia = member("u-bia", "bia");
  gameId = (await addToLibrary(ana, igdb, { igdbId: 114283, status: "playing" })).gameId;
  await addToLibrary(bia, igdb, { igdbId: 114283, status: "playing" });
});

const byHandle = (ctx: ServiceContext, period: Parameters<typeof getLeaderboard>[1]) =>
  Object.fromEntries(getLeaderboard(ctx, period).members.map((m) => [m.handle, m]));

describe("período", () => {
  test("semana começa na segunda; mês e ano no dia 1; sempre desde o começo", () => {
    expect(groupPeriodRange("week", TEST_TODAY)).toEqual({ from: "2026-11-16", to: TEST_TODAY });
    expect(groupPeriodRange("month", TEST_TODAY).from).toBe("2026-11-01");
    expect(groupPeriodRange("year", TEST_TODAY).from).toBe("2026-01-01");
    expect(groupPeriodRange("all", TEST_TODAY).from).toBe("0000-01-01");
  });
});

describe("ranking", () => {
  test("horas, dias e o mais jogado contam só as sessões do período", () => {
    logSession(ana, { gameId, minutes: 60, playedOn: "2026-11-18" });
    logSession(ana, { gameId, minutes: 30, playedOn: "2026-11-02" });
    logSession(bia, { gameId, minutes: 200, playedOn: "2026-10-30" });

    const week = byHandle(ana, "week");
    expect(week.ana).toMatchObject({ minutes: 60, playedDays: 1, isMe: true });
    expect(week.ana!.topGame).toMatchObject({ igdbId: 114283, minutes: 60 });
    expect(week.bia).toMatchObject({ minutes: 0, playedDays: 0, topGame: null, isMe: false });
    expect(byHandle(ana, "month").ana!.minutes).toBe(90);
    expect(byHandle(ana, "year").bia!.minutes).toBe(200);
  });

  test('em "sempre", as horas são o total da biblioteca (com o tempo de antes)', () => {
    logSession(bia, { gameId, minutes: 30, playedOn: "2026-11-10" });
    db.update(libraryEntries)
      .set({ priorMinutes: 600 })
      .where(eq(libraryEntries.userId, "u-bia"))
      .run();
    expect(byHandle(ana, "all").bia!.minutes).toBe(630);
    expect(byHandle(ana, "month").bia!.minutes).toBe(30);
  });

  test('em "sempre", o mais jogado também conta o tempo de fora das sessões', async () => {
    const undertale = (await addToLibrary(bia, igdb, { igdbId: 12517, status: "playing" })).gameId;
    logSession(bia, { gameId, minutes: 120, playedOn: "2026-11-10" });
    db.update(libraryEntries)
      .set({ priorMinutes: 600 })
      .where(eq(libraryEntries.gameId, undertale))
      .run();

    expect(byHandle(ana, "all").bia!.topGame).toMatchObject({ igdbId: 12517, minutes: 600 });
    expect(byHandle(ana, "year").bia!.topGame).toMatchObject({ igdbId: 114283, minutes: 120 });
  });

  test("zerados: só a primeira conclusão de cada jogo conta, e 100% à parte", () => {
    markCompleted(ana, gameId, { type: "main", date: "2025-12-01" });
    markCompleted(ana, gameId, { type: "full", date: "2026-11-17" });
    markCompleted(bia, gameId, { type: "main", date: "2026-11-18" });

    const week = byHandle(ana, "week");
    expect(week.ana).toMatchObject({ finished: 0, fullCompletions: 1 }); // replay não conta
    expect(week.bia).toMatchObject({ finished: 1, fullCompletions: 0 });
    expect(byHandle(ana, "all").ana!.finished).toBe(1);
  });

  test("conquistas no período e a mais rara", () => {
    const set = db
      .insert(achievementSets)
      .values({ source: "steam", externalId: "1", fetchedAt: "2026-11-01T00:00:00.000Z" })
      .returning()
      .get();
    const [common, rare] = db
      .insert(achievements)
      .values([
        { setId: set.id, externalId: "a", title: "Comum", rarity: 80 },
        { setId: set.id, externalId: "b", title: "Rara", rarity: 1.5 },
      ])
      .returning()
      .all();
    db.insert(userAchievementSets).values({ userId: "u-ana", gameId, setId: set.id }).run();
    db.insert(achievementUnlocks)
      .values([
        { userId: "u-ana", achievementId: common!.id, unlockedAt: "2026-11-18T10:00:00.000Z" },
        { userId: "u-ana", achievementId: rare!.id, unlockedAt: "2026-10-01T10:00:00.000Z" },
      ])
      .run();

    expect(byHandle(ana, "week").ana).toMatchObject({
      achievements: 1,
      rarestAchievement: { title: "Comum", rarity: 80, igdbId: 114283 },
    });
    expect(byHandle(ana, "year").ana).toMatchObject({
      achievements: 2,
      rarestAchievement: { title: "Rara", rarity: 1.5 },
    });
  });

  test("ofensiva com o mínimo da instância e o jogo do timer rodando", () => {
    logSession(bia, { gameId, minutes: 20, playedOn: "2026-11-18" });
    logSession(bia, { gameId, minutes: 20, playedOn: TEST_TODAY });
    expect(byHandle(ana, "week").bia!.streak).toBe(0); // mínimo padrão de 30min
    updateInstanceSettings(ana, { streakMinMinutes: 15 });
    expect(byHandle(ana, "week").bia!.streak).toBe(2);

    startTimer(ana, { gameId });
    expect(byHandle(bia, "week").ana!.playingNow).toMatchObject({ igdbId: 114283 });
  });

  test("quem desliga o compartilhamento, está suspenso ou não tem @apelido fica de fora", () => {
    expect(Object.keys(byHandle(ana, "week")).toSorted()).toEqual(["ana", "bia", "owner"]);
    updateSettings(bia, { shareWithGroup: false });
    db.update(user)
      .set({ disabledAt: "2026-11-01T00:00:00.000Z" })
      .where(eq(user.id, "owner"))
      .run();
    createTestContext({ db, userId: "sem-apelido" });

    expect(Object.keys(byHandle(ana, "week"))).toEqual(["ana"]);
    const seenByBia = getLeaderboard(bia, "week");
    expect(seenByBia.meHidden).toBe(true);
    expect(seenByBia.members.map((m) => m.handle)).toEqual(["ana"]);
  });

  test("nunca expõe preço nem notas de sessão", () => {
    logSession(ana, { gameId, minutes: 60, note: "segredo: chefe do palácio 3" });
    db.update(libraryEntries).set({ pricePaidCents: 19990, store: "Steam" }).run();
    const text = JSON.stringify([
      getLeaderboard(bia, "all"),
      getMemberProfile(bia, "ana"),
      getMemberStats(bia, "ana", {}),
      getGameInGroup(bia, 114283),
    ]);
    expect(text).not.toContain("19990");
    expect(text).not.toContain("segredo");
    expect(text).not.toContain("price");
  });
});

describe("perfil de alguém do grupo", () => {
  test("em andamento, conclusões recentes e totais", async () => {
    const undertale = (await addToLibrary(ana, igdb, { igdbId: 12517, status: "backlog" })).gameId;
    markCompleted(ana, undertale, { type: "main", date: "2026-11-01" });
    markCompleted(ana, undertale, { type: "full", date: "2026-11-10" });
    logSession(ana, { gameId, minutes: 45 });

    const profile = getMemberProfile(bia, "ana");
    expect(profile.member).toMatchObject({ handle: "ana", isMe: false });
    expect(profile.playing!.map((g) => g.name)).toEqual(["Persona 5 Royal"]);
    // Um item por jogo, com a conclusão mais recente.
    expect(profile.recentlyFinished).toMatchObject([
      { name: "Undertale", type: "full", completedOn: "2026-11-10" },
    ]);
    expect(profile.totals).toMatchObject({
      minutes: 45,
      finished: 1,
      fullCompletions: 1,
      games: 2,
    });
  });

  test("notas, da maior para a menor; escondidas somem de todo o grupo", () => {
    db.update(libraryEntries).set({ rating: 9 }).where(eq(libraryEntries.userId, "u-ana")).run();
    expect(getMemberProfile(bia, "ana").ratings).toMatchObject([
      { name: "Persona 5 Royal", rating: 9 },
    ]);
    expect(getGameInGroup(bia, 114283).find((e) => e.member.handle === "ana")?.rating).toBe(9);

    updateSettings(ana, { groupSections: { ratings: false } });
    const profile = getMemberProfile(bia, "ana");
    expect(profile.ratings).toBeNull();
    expect(profile.sections).not.toContain("ratings");
    expect(profile.playing!.map((g) => g.rating)).toEqual([null]);
    expect(getGameInGroup(bia, 114283).find((e) => e.member.handle === "ana")?.rating).toBeNull();
    markCompleted(ana, gameId, { type: "main", date: "2026-11-10" });
    expect(getMemberStats(bia, "ana", {}).records!.finished).toMatchObject([{ rating: null }]);
    const gamer = getMemberGamerProfile(bia, "ana");
    expect(gamer.ratingsShared).toBe(false);
    expect(JSON.stringify(gamer)).not.toContain('"avgRating":9');
  });

  test("jogos do ano: aparecem por padrão e somem quando a seção é desligada", () => {
    logSession(ana, { gameId, minutes: 60, playedOn: "2025-03-02" });
    logSession(ana, { gameId, minutes: 60, playedOn: "2026-03-02" });
    setYearAward(ana, { year: 2025, gameId });
    setYearAward({ ...ana, today: "2026-12-17" }, { year: 2026, gameId });
    expect(getMemberProfile(bia, "ana").yearAwards).toMatchObject([
      { year: 2026, name: "Persona 5 Royal" },
      { year: 2025, name: "Persona 5 Royal" },
    ]);
    // O ranking do ano mostra o jogo do ano; os outros períodos, não.
    expect(byHandle(bia, "year").ana?.gameOfYear).toMatchObject({ igdbId: 114283 });
    expect(byHandle(bia, "month").ana?.gameOfYear).toBeNull();
    expect(byHandle(bia, "year").bia?.gameOfYear).toBeNull();
    // Na página do jogo, quem elegeu aparece com os anos.
    const entry = () => getGameInGroup(bia, 114283).find((e) => e.member.handle === "ana");
    expect(entry()?.gameOfYear).toEqual([2025, 2026]);

    updateSettings(ana, { groupSections: { yearAwards: false } });
    const profile = getMemberProfile(bia, "ana");
    expect(profile.yearAwards).toBeNull();
    expect(profile.sections).not.toContain("yearAwards");
    expect(byHandle(bia, "year").ana?.gameOfYear).toBeNull();
    expect(entry()?.gameOfYear).toEqual([]);
  });

  test("estatísticas: linha do tempo do ano e o que está desligado vem null", () => {
    logSession(ana, { gameId, minutes: 60, playedOn: "2026-03-02" });
    logSession(ana, { gameId, minutes: 30, playedOn: "2026-03-03" });

    const stats = getMemberStats(bia, "ana", { year: 2026 });
    expect(stats.years).toContain(2026);
    expect(stats.timeline!.games).toMatchObject([
      { name: "Persona 5 Royal", minutes: 90, spans: [{ from: "2026-03-02", to: "2026-03-03" }] },
    ]);
    expect(stats.heatmap!.totalMinutes).toBe(90);
    // Comprei × zerei mostra dinheiro: só aparece se a pessoa ligar.
    expect(stats.purchases).toBeNull();

    updateSettings(ana, { groupSections: { timeline: false, purchases: true } });
    const after = getMemberStats(bia, "ana", { year: 2026 });
    expect(after.timeline).toBeNull();
    expect(after.purchases).not.toBeNull();
  });

  test("perfil de gamer: só os rankings ligados", () => {
    logSession(ana, { gameId, minutes: 60 });
    updateSettings(ana, { groupSections: { developers: false, criteria: false } });
    const gamer = getMemberGamerProfile(bia, "ana");
    expect(gamer.developers).toBeNull();
    expect(gamer.criteria).toBeNull();
    expect(gamer.genres).not.toBeNull();
    expect(getMemberProfile(bia, "ana").sections).not.toContain("developers");
  });

  test("quem não está no grupo: 404", () => {
    updateSettings(ana, { shareWithGroup: false });
    expect(() => getMemberStats(bia, "ana", {})).toThrow(NotFoundError);
    expect(() => getMemberGamerProfile(bia, "ana")).toThrow(NotFoundError);
    expect(() => getMemberProfile(bia, "ana")).toThrow(NotFoundError);
    expect(() => getMemberProfile(bia, "ninguem")).toThrow(NotFoundError);
  });
});

describe("o jogo no grupo", () => {
  test("quem tem o jogo, os que mais jogaram primeiro; jogo desconhecido: lista vazia", () => {
    logSession(bia, { gameId, minutes: 120 });
    logSession(ana, { gameId, minutes: 30 });
    markCompleted(bia, gameId, { type: "main" });

    const entries = getGameInGroup(ana, 114283);
    expect(
      entries.map((e) => [e.member.handle, e.minutesPlayed, e.completion?.best ?? null]),
    ).toEqual([
      ["bia", 120, "main"],
      ["ana", 30, null],
    ]);
    expect(getGameInGroup(ana, 999)).toEqual([]);
  });
});
