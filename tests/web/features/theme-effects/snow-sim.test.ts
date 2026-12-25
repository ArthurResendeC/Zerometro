import { describe, expect, test } from "bun:test";
import {
  BRUSH,
  COL,
  createSnow,
  maxPileFor,
  pileSnapshot,
  pileTop,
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
  test("o monte cresce devagar, cada vez mais devagar, e nunca passa do teto", () => {
    const snow = createSnow(800, 600, null, seeded());
    run(snow, 60);
    const minute = mean(snow.pile) / snow.maxPile;
    // No primeiro minuto, só uma camada fina.
    expect(minute).toBeGreaterThan(0.02);
    expect(minute).toBeLessThan(0.15);
    run(snow, 540);
    const tenMinutes = mean(snow.pile) / snow.maxPile;
    // Em 10 minutos, perto da metade: subiu menos de 10× o primeiro minuto (vai freando).
    expect(tenMinutes).toBeGreaterThan(0.3);
    expect(tenMinutes).toBeLessThan(minute * 10);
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
