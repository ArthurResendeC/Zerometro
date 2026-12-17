import { describe, expect, test } from "bun:test";
import { bracketMatches, bracketStep } from "@shared/year-recap-bracket";

/** Joga o mata-mata inteiro escolhendo sempre com `choose` e devolve os duelos e o campeão. */
function play(count: number, choose: (a: number, b: number) => number) {
  const picks: number[] = [];
  const matches: string[] = [];
  for (;;) {
    const step = bracketStep(count, picks);
    if (step.kind === "champion") return { matches, champion: step.winner };
    matches.push(`${step.round}:${step.a}x${step.b}`);
    picks.push(choose(step.a, step.b));
  }
}

const favorite = (a: number, b: number) => Math.min(a, b);

describe("mata-mata", () => {
  test("um candidato: campeão por W.O.", () => {
    expect(bracketStep(1, [])).toEqual({ kind: "champion", winner: 0 });
  });

  test("8 candidatos: chaveamento 1×8, 4×5, 2×7, 3×6 e 7 duelos", () => {
    const { matches, champion } = play(8, favorite);
    expect(matches).toEqual([
      "quarterfinal:0x7",
      "quarterfinal:3x4",
      "quarterfinal:1x6",
      "quarterfinal:2x5",
      "semifinal:0x3",
      "semifinal:1x2",
      "final:0x1",
    ]);
    expect(champion).toBe(0);
    expect(bracketMatches(8)).toBe(7);
  });

  test("zebra: o último cabeça de chave pode ganhar", () => {
    expect(play(8, Math.max).champion).toBe(7);
  });

  test("5 candidatos: os 3 primeiros passam direto (bye)", () => {
    const { matches } = play(5, favorite);
    expect(matches).toEqual(["quarterfinal:3x4", "semifinal:0x3", "semifinal:1x2", "final:0x1"]);
    expect(bracketMatches(5)).toBe(4);
  });

  test("3 candidatos: o favorito espera na final", () => {
    expect(play(3, Math.max).matches).toEqual(["semifinal:1x2", "final:0x2"]);
  });

  test("informa o duelo da rodada e quantos ela tem", () => {
    expect(bracketStep(6, [])).toMatchObject({ round: "quarterfinal", match: 0, matches: 2 });
    expect(bracketStep(6, [4])).toMatchObject({ a: 2, b: 5, match: 1, matches: 2 });
  });

  test("escolha que não é do duelo é ignorada (o duelo continua em aberto)", () => {
    expect(bracketStep(2, [5])).toMatchObject({ kind: "match", a: 0, b: 1 });
  });
});
