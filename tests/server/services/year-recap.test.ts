import { beforeEach, describe, expect, test } from "bun:test";
import { games, yearAwards } from "@server/db/schema";
import { createFakeIgdb, createTestContext, fakeIgdbGame, rateGut } from "@tests/helpers/server";
import { markCompleted } from "@server/services/completions";
import type { ServiceContext } from "@server/services/infra/context";
import { addToLibrary, removeFromLibrary, updateLibraryEntry } from "@server/services/library";
import { logSession } from "@server/services/sessions";
import {
  clearYearAward,
  getYearAward,
  listYearAwards,
  setYearAward,
  yearsAwarded,
} from "@server/services/year-awards";
import { buildQuiz, getYearRecap, recapYears, yearCandidates } from "@server/services/year-recap";
import { hoursLabel, introLine } from "@shared/year-recap-text";
import { eq } from "drizzle-orm";

// Hoje: 17/12/2026, então a retrospectiva de 2026 já abriu (abre em 1º de dezembro).
const TODAY = "2026-12-17";
const NOW = new Date("2026-12-17T18:00:00.000Z");

const names = [
  "Persona 5 Royal",
  "Undertale",
  "Hades",
  "The Witcher 3",
  "Celeste",
  "Hollow Knight",
  "Tetris",
  "Outer Wilds",
  "Disco Elysium",
  "Balatro",
];
const igdb = createFakeIgdb(
  names.map((name, i) =>
    fakeIgdbGame({
      igdbId: 1000 + i,
      name,
      releaseYear: name === "Tetris" ? 1984 : name === "Balatro" ? 2026 : 2018,
      genres: i % 2 ? ["Indie"] : ["Role-playing (RPG)"],
    }),
  ),
);

let ctx: ServiceContext;
let ids: number[];

beforeEach(async () => {
  ctx = createTestContext({ today: TODAY, now: NOW });
  ids = await Promise.all(
    names.map(
      async (_, i) =>
        (await addToLibrary(ctx, igdb, { igdbId: 1000 + i, status: "playing" })).gameId,
    ),
  );
});

const play = (playedOn: string, minutes: number, index = 0) =>
  logSession(ctx, { gameId: ids[index]!, minutes, playedOn });

const yearRecap = (year?: number, today = TODAY) =>
  getYearRecap(ctx, { today, timeZone: "America/Sao_Paulo", year });

describe("ano", () => {
  test("sem ano: o atual a partir de dezembro; antes disso, o passado", () => {
    expect(yearRecap().year).toBe(2026);
    expect(yearRecap(undefined, "2026-11-30").year).toBe(2025);
    // Um ano que ainda não abriu vira o mais recente aberto.
    expect(yearRecap(2026, "2026-11-30").year).toBe(2025);
    expect(yearRecap(2027).year).toBe(2026);
  });

  test("anos com algo para mostrar, só os abertos", () => {
    play("2024-05-01", 60);
    play("2026-03-01", 60);
    expect(recapYears(ctx, TODAY)).toEqual([2026, 2024]);
    expect(recapYears(ctx, "2026-11-30")).toEqual([2024]);
  });

  test("totais, meses, sequência e o ano anterior", () => {
    play("2025-06-01", 500);
    play("2026-01-10", 60);
    play("2026-03-01", 120);
    play("2026-03-02", 30, 1);
    play("2026-03-03", 45);
    play("2026-12-01", 10);

    const r = yearRecap(2026);

    expect(r).toMatchObject({
      year: 2026,
      from: "2026-01-01",
      to: "2026-12-31",
      inProgress: true,
      totalMinutes: 265,
      previousMinutes: 500,
      sessions: 5,
      playedDays: 5,
      daysInYear: 365,
      longestRun: 3,
      bestMonth: { month: 3, minutes: 195 },
      gamesPlayed: 2,
      firstGame: { name: "Persona 5 Royal", playedOn: "2026-01-10" },
    });
    expect(r.months.map((m) => m.minutes)).toEqual([60, 0, 195, 0, 0, 0, 0, 0, 0, 0, 0, 10]);
    // 01/03/2026 é um domingo (6): o dia com mais minutos.
    expect(r.favoriteWeekday).toEqual({ weekday: 6, minutes: 120 });
    expect(yearRecap(2025).inProgress).toBe(false);
  });

  test("jogo mais antigo e lançamentos do ano", () => {
    play("2026-02-01", 30, 6); // Tetris, 1984
    play("2026-02-02", 30, 9); // Balatro, 2026
    play("2026-02-03", 30, 0);
    const r = yearRecap(2026);
    expect(r.oldestGame).toMatchObject({ name: "Tetris", releaseYear: 1984, minutes: 30 });
    expect(r.releasesPlayed).toBe(1);
  });

  test("plataformas: a da sessão ou, sem ela, a do jogo", () => {
    updateLibraryEntry(ctx, ids[0]!, { platformPlayed: "PS5" });
    play("2026-02-01", 90, 0);
    logSession(ctx, { gameId: ids[1]!, minutes: 30, playedOn: "2026-02-02", platform: "PC" });
    expect(yearRecap(2026).platforms).toEqual([
      { platform: "PS5", minutes: 90 },
      { platform: "PC", minutes: 30 },
    ]);
  });

  test("compras do ano: gasto, de graça, assinatura e nunca jogados", () => {
    updateLibraryEntry(ctx, ids[0]!, { acquiredOn: "2026-01-05", pricePaidCents: 19990 });
    updateLibraryEntry(ctx, ids[1]!, { acquiredOn: "2026-02-05", pricePaidCents: 0 });
    updateLibraryEntry(ctx, ids[2]!, { acquiredOn: "2026-03-05", viaSubscription: true });
    updateLibraryEntry(ctx, ids[3]!, { acquiredOn: "2025-03-05", pricePaidCents: 5000 });
    play("2026-02-01", 30, 0);

    expect(yearRecap(2026).purchases).toEqual({
      games: 3,
      spentCents: 19990,
      free: 1,
      viaSubscription: 1,
      neverPlayed: 2,
    });
  });

  test("notas do ano: média, a maior e a menor", () => {
    rateGut(ctx, ids[0]!, 9);
    rateGut(ctx, ids[1]!, 4);
    rateGut(ctx, ids[1]!, 6); // a mais recente vale
    const { ratings } = yearRecap(2026);
    expect(ratings.count).toBe(2);
    expect(ratings.average).toBe(7.5);
    expect(ratings.best).toMatchObject({ name: "Persona 5 Royal" });
    expect(ratings.worst).toMatchObject({ name: "Undertale" });
  });

  test("zerados: por mês e o mais rápido contra o tempo do IGDB", () => {
    play("2026-04-01", 600, 0); // história: 315.000 s = 5.250 min
    play("2026-04-02", 1000, 2);
    play("2026-04-03", 1000, 2);
    play("2026-04-04", 1000, 2);
    markCompleted(ctx, ids[0]!, { type: "main", date: "2026-04-10" });
    markCompleted(ctx, ids[2]!, { type: "main", date: "2026-06-10" });

    const r = yearRecap(2026);
    expect(r.finishedSummary.games).toBe(2);
    expect(r.finishedByMonth[3]).toBe(1);
    expect(r.finishedByMonth[5]).toBe(1);
    expect(r.fastestFinish).toMatchObject({ game: { name: "Persona 5 Royal" }, ratio: 0.11 });
  });
});

describe("candidatos ao jogo do ano", () => {
  test("os 3 mais jogados, os zerados (maior nota primeiro) e no máximo 8", () => {
    // 10 jogos com tempos decrescentes: 0 é o mais jogado.
    ids.forEach((_, i) => play(`2026-05-${String(i + 1).padStart(2, "0")}`, 1000 - i * 50, i));
    for (const i of [5, 6, 7, 8, 9])
      markCompleted(ctx, ids[i]!, { type: "main", date: "2026-06-01" });
    rateGut(ctx, ids[9]!, 10);
    rateGut(ctx, ids[5]!, 2);

    const candidates = yearCandidates(ctx, 2026);
    expect(candidates).toHaveLength(8);
    // Entram os 3 mais jogados e os 5 zerados; o 4º e o 5º mais jogados ficam sem vaga. A ordem
    // é a de minutos no ano.
    expect(candidates.map((c) => c.name)).toEqual([
      "Persona 5 Royal",
      "Undertale",
      "Hades",
      "Hollow Knight",
      "Tetris",
      "Outer Wilds",
      "Disco Elysium",
      "Balatro",
    ]);
    expect(candidates.find((c) => c.name === "Balatro")).toMatchObject({
      finished: true,
      rating: 10,
    });
  });

  test("sem repetir quem é mais jogado e zerado", () => {
    play("2026-05-01", 100, 0);
    markCompleted(ctx, ids[0]!, { type: "main", date: "2026-06-01" });
    expect(yearCandidates(ctx, 2026).map((c) => c.name)).toEqual(["Persona 5 Royal"]);
  });

  test("zerado no ano sem sessão no ano entra com 0 minutos", () => {
    play("2025-05-01", 100, 1);
    markCompleted(ctx, ids[1]!, { type: "main", date: "2026-01-02" });
    expect(yearCandidates(ctx, 2026)).toMatchObject([{ name: "Undertale", minutes: 0 }]);
  });
});

describe("jogo do ano", () => {
  beforeEach(() => {
    play("2026-05-01", 100, 0);
    play("2026-05-02", 50, 1);
  });

  test("elege, troca, lista e desfaz", () => {
    expect(setYearAward(ctx, { year: 2026, gameId: ids[0]! })).toMatchObject({
      year: 2026,
      name: "Persona 5 Royal",
    });
    setYearAward(ctx, { year: 2026, gameId: ids[1]! });
    expect(getYearAward(ctx, 2026)).toMatchObject({ name: "Undertale" });
    expect(listYearAwards(ctx)).toHaveLength(1);
    expect(yearsAwarded(ctx, ids[1]!)).toEqual([2026]);
    expect(yearRecap(2026).award).toMatchObject({ gameId: ids[1] });

    clearYearAward(ctx, 2026);
    expect(getYearAward(ctx, 2026)).toBeNull();
  });

  test("recusa jogo fora da disputa e ano que não abriu", () => {
    expect(() => setYearAward(ctx, { year: 2026, gameId: ids[5]! })).toThrow("não está na disputa");
    const november = createTestContext({ db: ctx.db, userId: ctx.userId, today: "2026-11-30" });
    expect(() => setYearAward(november, { year: 2026, gameId: ids[0]! })).toThrow(
      "ainda não abriu",
    );
  });

  test("o voto continua se o jogo sai da biblioteca; some se o jogo some do cache", () => {
    setYearAward(ctx, { year: 2026, gameId: ids[0]! });
    removeFromLibrary(ctx, ids[0]!);
    expect(getYearAward(ctx, 2026)).toMatchObject({ name: "Persona 5 Royal" });
    ctx.db.delete(games).where(eq(games.id, ids[0]!)).run();
    expect(ctx.db.select().from(yearAwards).all()).toHaveLength(0);
  });
});

describe("quiz", () => {
  const base = {
    totalMinutes: 0,
    topGames: [],
    months: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, minutes: 0 })),
    bestMonth: null,
    finishedSummary: { games: 0, replays: 0, full: 0 },
    favoriteWeekday: null,
    playedDays: 0,
    gamesPlayed: 0,
  };

  test("sem dados, sem perguntas", () => {
    expect(buildQuiz(base, 1)).toEqual([]);
  });

  test("com o ano cheio, as 5 perguntas, com a resposta certa entre 4 opções", () => {
    ids.forEach((_, i) => play(`2026-0${(i % 9) + 1}-0${(i % 7) + 1}`, 500 - i * 20, i));
    markCompleted(ctx, ids[0]!, { type: "main", date: "2026-06-01" });
    const r = yearRecap(2026);

    expect(r.quiz.map((q) => q.id)).toEqual(["hours", "topGame", "month", "finished", "weekday"]);
    for (const q of r.quiz) {
      expect(q.options).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
    }
    const hours = r.quiz.find((q) => q.id === "hours")!;
    if (hours.id !== "hours") throw new Error();
    const right = hours.options[hours.answer]!;
    expect(r.totalMinutes / 60).toBeGreaterThanOrEqual(right.min);
    expect(r.totalMinutes / 60).toBeLessThan(right.max);
    expect(hours.options[0]!.min).toBeGreaterThanOrEqual(0);

    const top = r.quiz.find((q) => q.id === "topGame")!;
    if (top.id !== "topGame") throw new Error();
    expect(top.options[top.answer]!.name).toBe("Persona 5 Royal");

    const finished = r.quiz.find((q) => q.id === "finished")!;
    expect(finished.options[finished.answer]).toBe(1);
  });

  test("a abertura não entrega a resposta da pergunta das horas, logo depois dela", () => {
    for (const day of ["02", "03", "04", "05", "06", "07"]) play(`2026-03-${day}`, 910);
    const r = yearRecap(2026);
    expect(r.quiz[0]?.id).toBe("hours");
    // Cada semente sorteia uma das variantes da frase: todas passam pela conferência.
    for (const seed of Array.from({ length: 30 }, (_, i) => i)) {
      for (const locale of ["pt-BR", "en"] as const) {
        const line = introLine({ ...r, seed }, locale);
        expect(line).not.toContain(hoursLabel(r.totalMinutes, locale));
        expect(line).not.toMatch(/\d+\s?h/);
      }
    }
  });

  test("determinístico: a mesma semente traz as mesmas opções", () => {
    const recap = {
      ...base,
      totalMinutes: 4321,
      finishedSummary: { games: 3, replays: 0, full: 0 },
    };
    expect(buildQuiz(recap, 42)).toEqual(buildQuiz(recap, 42));
  });
});
