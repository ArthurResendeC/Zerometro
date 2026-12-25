import { describe, expect, test } from "bun:test";
import {
  BRUSH,
  COL,
  createSnow,
  grabBall,
  maxPileFor,
  movePointer,
  pileSnapshot,
  pileTop,
  releaseBall,
  type Snow,
  step,
  sweep,
} from "@/features/theme-effects/snow-sim";

/** Aleatório com semente, para o teste não variar. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const run = (snow: Snow, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) step(snow, 1 / 60);
};
const total = (snow: Snow) => Array.from(snow.pile).reduce((a, b) => a + b, 0) * COL;
const mean = (values: ArrayLike<number>) =>
  Array.from(values).reduce((a, b) => a + b, 0) / values.length;
/** Uma tela de 800×600 com o monte em 70% da altura máxima, sem flocos caindo (só o que o teste faz). */
function fullSnow() {
  const snow = createSnow(800, 600, Array(50).fill(0.7), seeded());
  snow.flakes = [];
  return snow;
}

describe("neve que acumula", () => {
  test("o monte cresce com o tempo e nunca passa do teto", () => {
    const snow = createSnow(800, 600, null, seeded());
    run(snow, 30);
    const early = mean(snow.pile);
    expect(early).toBeGreaterThan(0);
    run(snow, 600);
    expect(mean(snow.pile)).toBeGreaterThan(snow.maxPile * 0.6);
    expect(Math.max(...snow.pile)).toBeLessThanOrEqual(snow.maxPile);
  });

  test("no celular o monte é mais baixo", () => {
    expect(maxPileFor(390, 844)).toBeLessThan(maxPileFor(1280, 844));
  });

  test("o monte guardado volta noutra largura", () => {
    const snow = createSnow(800, 600, null, seeded());
    snow.pile.fill(snow.maxPile / 2);
    const again = createSnow(1200, 900, pileSnapshot(snow), seeded());
    expect(again.maxPile).toBe(maxPileFor(1200, 900));
    expect(mean(again.pile)).toBeCloseTo(again.maxPile / 2, 0);
  });
});

describe("vassoura", () => {
  test("tira só a neve logo abaixo do cursor e empurra parte para a frente", () => {
    const snow = fullSnow();
    const surface = pileTop(snow, 400);
    const before = total(snow);
    expect(sweep(snow, 400, surface + 4, 5)).toBeGreaterThan(0);
    // Embaixo do cursor, a neve some até o fundo do círculo; o resto do monte fica.
    expect(pileTop(snow, 400)).toBeCloseTo(surface + 4 + BRUSH, 0);
    expect(pileTop(snow, 400 - BRUSH - 4 * COL)).toBe(surface);
    // À frente (o cursor ia para a direita), um montinho.
    expect(pileTop(snow, 400 + BRUSH + COL)).toBeLessThan(surface);
    // Parte virou migalha, que cai (nada sobe).
    expect(total(snow)).toBeLessThan(before);
    expect(snow.flakes.every((f) => f.crumb && f.vy >= 0)).toBe(true);
  });

  test("acima do monte não faz nada", () => {
    const snow = fullSnow();
    expect(sweep(snow, 400, 100)).toBe(0);
  });

  test("o rastro não se fecha sozinho", () => {
    const snow = fullSnow();
    const surface = pileTop(snow, 400);
    sweep(snow, 400, surface + 10);
    const hole = pileTop(snow, 400);
    run(snow, 5);
    // Em 5 s, as bordas escorregam um pouco, mas o buraco segue com mais de 2/3 da fundura.
    expect(hole - pileTop(snow, 400)).toBeLessThan((hole - surface) / 3);
  });
});

/** Rola o cursor de lado pela neve, de `from` até `to`, 4 px por vez. */
function rollAcross(snow: Snow, from: number, to: number) {
  const y = pileTop(snow, from) + 4;
  for (let x = from; x <= to; x += 4) movePointer(snow, x, y, x / 1000);
}

describe("bola de neve", () => {
  test("rolar de lado pela neve faz uma bola, que cresce enquanto rola", () => {
    const snow = fullSnow();
    rollAcross(snow, 100, 160);
    expect(snow.balls).toHaveLength(1);
    const small = snow.balls[0]!.r;
    rollAcross(snow, 164, 500);
    expect(snow.balls).toHaveLength(1);
    expect(snow.balls[0]!.r).toBeGreaterThan(small);
    // A bola recolheu a neve por onde passou.
    expect(pileTop(snow, 400)).toBeGreaterThan(600 - snow.maxPile * 0.7);
  });

  test("arremessada para o lado, sai da tela e some", () => {
    const snow = fullSnow();
    rollAcross(snow, 100, 400);
    const ball = snow.balls[0]!;
    grabBall(snow, ball, ball.x, ball.y, 1);
    movePointer(snow, ball.x + 40, 300, 1.025);
    movePointer(snow, ball.x + 40, 280, 1.05);
    releaseBall(snow, 1.05);
    expect(ball.vx).toBeGreaterThan(500);
    run(snow, 2);
    expect(snow.balls).toHaveLength(0);
  });

  test("solta de perto do chão, pousa e fica", () => {
    const snow = fullSnow();
    rollAcross(snow, 100, 400);
    const ball = snow.balls[0]!;
    grabBall(snow, ball, ball.x, ball.y, 1);
    movePointer(snow, ball.x, ball.y - 30, 1.5);
    releaseBall(snow, 2);
    run(snow, 1);
    expect(snow.balls).toHaveLength(1);
    expect(ball.state).toBe("resting");
  });

  test("jogada com força no chão, se desfaz e devolve a neve ao monte", () => {
    const snow = fullSnow();
    rollAcross(snow, 100, 400);
    const ball = snow.balls[0]!;
    grabBall(snow, ball, 600, 100, 1);
    movePointer(snow, 600, 200, 1.05);
    releaseBall(snow, 1.05);
    const before = total(snow);
    run(snow, 1);
    expect(snow.balls).toHaveLength(0);
    expect(total(snow)).toBeGreaterThan(before);
  });
});
