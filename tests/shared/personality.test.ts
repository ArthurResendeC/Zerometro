import { describe, expect, test } from "bun:test";
import { computePersonality, type PersonalitySignals, strength } from "@shared/personality";

/** Alguém que jogou um pouco de tudo sem se destacar em nada. */
const neutral: PersonalitySignals = {
  gamesStarted: 8,
  gamesFinished: 3,
  fullCompletions: 0,
  totalMinutes: 3000,
  topGame: { name: "Hades", share: 0.2 },
  indieShare: 0.2,
  multiplayerShare: 0.1,
  retroShare: 0.1,
  freshShare: 0.2,
  longGameShare: 0.3,
  shortFinished: { share: 0.3, count: 3 },
  genreCount: 4,
  genreSpread: 0.5,
  achievements: null,
  ratings: { count: 3, average: 7.5 },
  backlog: 4,
  purchases: null,
  recentDailyMinutes: 45,
  rhythm: { timedMinutes: 2000, dawnShare: 0.05, morningShare: 0.1, nightShare: 0.4 },
  weekendShare: 0.35,
  medianSessionMinutes: 60,
  bestStreakDays: 5,
};

describe("strength", () => {
  test("0,5 no começo da régua, 1 no fim, null antes; invertida quando full < start", () => {
    expect(strength(0.4, 0.4, 0.8)).toBe(0.5);
    expect(strength(0.8, 0.4, 0.8)).toBe(1);
    expect(strength(2, 0.4, 0.8)).toBe(1);
    expect(strength(0.39, 0.4, 0.8)).toBeNull();
    // Sessões curtas: quanto menor, mais forte.
    expect(strength(15, 40, 15)).toBe(1);
    expect(strength(50, 40, 15)).toBeNull();
  });
});

describe("computePersonality", () => {
  test("sem nada que se destaque nem pouco tempo por dia, não há personalidade", () => {
    expect(computePersonality(neutral)).toEqual({ main: null, traits: [] });
  });

  test("quem nunca jogou fica sem personalidade (nem casual)", () => {
    const empty = { ...neutral, gamesStarted: 0, gamesFinished: 0, recentDailyMinutes: 0 };
    expect(computePersonality(empty).main).toBeNull();
  });

  test("o mais forte vira a personalidade e os outros, traços em ordem de força", () => {
    const personality = computePersonality({
      ...neutral,
      indieShare: 0.8, // Autêntico no máximo
      recentDailyMinutes: 150, // Hardcore raspando
      weekendShare: 0.7, // Fim de semana no meio
    });

    expect(personality.main).toMatchObject({
      id: "authentic",
      title: "Autêntico",
      score: 1,
      fact: "80% das horas em jogos independentes.",
    });
    expect(personality.traits.map((t) => t.id)).toEqual(["weekendWarrior", "hardcore"]);
  });

  test("no máximo 3 traços; em empate, vale a ordem da lista", () => {
    const personality = computePersonality({
      ...neutral,
      indieShare: 0.4,
      retroShare: 0.35,
      freshShare: 0.45,
      multiplayerShare: 0.4,
      bestStreakDays: 21,
    });

    expect(personality.main?.id).toBe("authentic");
    expect(personality.traits.map((t) => t.id)).toEqual(["nostalgic", "trendy", "social"]);
  });

  test("casual só como personalidade, nunca como traço", () => {
    const calm = computePersonality({ ...neutral, recentDailyMinutes: 12 });
    expect(calm.main).toMatchObject({
      id: "casual",
      fact: "Média de 12min por dia nos últimos 90 dias.",
    });

    const calmIndie = computePersonality({ ...neutral, recentDailyMinutes: 12, indieShare: 0.6 });
    expect(calmIndie.main?.id).toBe("authentic");
    expect(calmIndie.traits.map((t) => t.id)).not.toContain("casual");
  });

  test("completista e explorador são lados opostos da taxa de zerados", () => {
    const finisher = computePersonality({ ...neutral, gamesStarted: 10, gamesFinished: 9 });
    expect(finisher.main).toMatchObject({
      id: "completionist",
      fact: "Zerou 9 dos 10 jogos que começou (90%).",
    });

    const taster = computePersonality({ ...neutral, gamesStarted: 40, gamesFinished: 4 });
    expect(taster.main).toMatchObject({ id: "explorer", score: 1 });
    expect(taster.traits.map((t) => t.id)).not.toContain("completionist");
  });

  test("fatos com os números do sinal (fiel, coruja, promoções)", () => {
    const personality = computePersonality({
      ...neutral,
      topGame: { name: "Stardew Valley", share: 0.6 },
      rhythm: { timedMinutes: 3000, dawnShare: 0.3, morningShare: 0, nightShare: 0.5 },
      purchases: { count: 6, avgCents: 1250 },
    });
    const facts = Object.fromEntries(
      [personality.main!, ...personality.traits].map((t) => [t.id, t.fact]),
    );

    expect(facts.loyal).toBe("60% de todas as horas em Stardew Valley.");
    expect(facts.owl).toBe("30% do tempo cronometrado entre meia-noite e 6h.");
    expect(facts.bargainHunter).toBe("Pagou em média R$ 12,50 por jogo (6 compras).");
  });
});
