// Simulação da neve do Noite Feliz, sem DOM (o canvas fica em snowfall.tsx). Os flocos caem com
// vento e balanço e pousam num monte no pé da tela: um mapa de alturas, uma coluna a cada COL px,
// que só desmorona onde a parede passa do ângulo de repouso (o rastro da vassoura fica nítido).
// O cursor é uma vassoura pequena que empurra a neve para a frente e solta migalhas que caem.
// Coordenadas em px CSS, y para baixo; massa de neve em px² (altura × largura no monte).

/** Largura de cada coluna do monte, em px. */
export const COL = 4;
/** Segundos para o monte chegar perto da altura máxima, com a neve caindo sem ninguém varrer. */
const FILL_SECONDS = 600;
/** Raio da vassoura (o cursor), em px. */
export const BRUSH = 14;
/** Inclinação máxima do monte (altura por largura): acima dela, a parede desmorona. */
const REPOSE = 1.1;
/** Quanto o monte se alisa sozinho, por segundo (bem pouco: só tira a aspereza dos pousos). */
const SMOOTH = 0.5;
/** Fração da neve varrida que vai para a frente da vassoura (o resto vira migalha). */
const PLOW = 0.55;
/** Teto de flocos na tela, contando as migalhas. */
const MAX_FLAKES = 440;
export interface Flake {
  x: number;
  y: number;
  /** Raio, em px. */
  r: number;
  /** Velocidade de queda, em px/s. */
  vy: number;
  /** Velocidade lateral (só as migalhas usam; a neve vai com o vento). */
  vx: number;
  phase: number;
  /** Migalha da vassoura: cai, pousa no monte e não volta ao céu. */
  crumb: boolean;
}

export interface Snow {
  width: number;
  height: number;
  /** Altura máxima do monte, em px. */
  maxPile: number;
  /** Altura do monte em cada coluna, em px. */
  pile: Float32Array;
  flakes: Flake[];
  /** Neve que cada floco pousado acrescenta ao monte, em px² (calibrada por FILL_SECONDS). */
  deposit: number;
  time: number;
  random: () => number;
  /** Última posição do cursor (null quando ele sai ou o dedo levanta). */
  cursor: { x: number; y: number } | null;
}

/**
 * Altura máxima do monte: ~16% da altura (entre 56 e 140 px); no celular, onde cada pedaço da tela
 * conta, ~10% (até 90 px).
 */
export function maxPileFor(width: number, height: number): number {
  const narrow = width < 640;
  return Math.round(
    Math.min(narrow ? 90 : 140, Math.max(narrow ? 48 : 56, height * (narrow ? 0.1 : 0.16))),
  );
}

/** Quantos flocos cabem numa tela: um a cada ~4500 px², entre 60 e 320. */
function flakeCountFor(width: number, height: number): number {
  return Math.round(Math.min(320, Math.max(60, (width * height) / 4500)));
}

function newFlake(snow: Snow, y: number): Flake {
  const { random } = snow;
  const r = 1 + random() * random() * 2.4;
  return {
    x: random() * snow.width,
    y,
    r,
    vy: 18 + r * 14 + random() * 10,
    vx: 0,
    phase: random() * Math.PI * 2,
    crumb: false,
  };
}

/** A neve de uma tela, com o monte em `pile` (alturas de 0 a 1, de outra largura) ou vazio. */
export function createSnow(
  width: number,
  height: number,
  pile: ArrayLike<number> | null = null,
  random: () => number = Math.random,
): Snow {
  const snow: Snow = {
    width,
    height,
    maxPile: maxPileFor(width, height),
    pile: new Float32Array(Math.ceil(width / COL) + 1),
    flakes: [],
    deposit: 0,
    time: 0,
    random,
    cursor: null,
  };
  if (pile && pile.length > 1) {
    for (let i = 0; i < snow.pile.length; i++) {
      const at = (i / (snow.pile.length - 1)) * (pile.length - 1);
      const lo = Math.floor(at);
      const hi = Math.min(pile.length - 1, lo + 1);
      const v = pile[lo]! + (pile[hi]! - pile[lo]!) * (at - lo);
      snow.pile[i] = Math.min(1, Math.max(0, v)) * snow.maxPile;
    }
  }
  const count = flakeCountFor(width, height);
  let fallRate = 0;
  for (let i = 0; i < count; i++) {
    const flake = newFlake(snow, random() * height);
    snow.flakes.push(flake);
    fallRate += flake.vy / height;
  }
  // Pousos por segundo × deposit = largura × (subida do monte por segundo).
  snow.deposit = (width * (snow.maxPile / FILL_SECONDS)) / Math.max(fallRate, 1e-6);
  return snow;
}

/** O monte em alturas de 0 a 1, para guardar e retomar noutra largura (`createSnow`). */
export function pileSnapshot(snow: Snow): number[] {
  return Array.from(snow.pile, (h) => Math.round((h / snow.maxPile) * 1000) / 1000);
}

const colAt = (snow: Snow, x: number) =>
  Math.min(snow.pile.length - 1, Math.max(0, Math.round(x / COL)));

/** Topo do monte (y) em `x`. */
export function pileTop(snow: Snow, x: number): number {
  return snow.height - snow.pile[colAt(snow, x)]!;
}

/** Põe `area` px² de neve no monte em volta de `x`, num sino de `spread` colunas para cada lado. */
function addToPile(snow: Snow, x: number, area: number, spread = 2) {
  const center = Math.round(x / COL);
  let total = 0;
  for (let d = -spread; d <= spread; d++) total += 1 - Math.abs(d) / (spread + 1);
  for (let d = -spread; d <= spread; d++) {
    const i = center + d;
    if (i < 0 || i >= snow.pile.length) continue;
    const share = (1 - Math.abs(d) / (spread + 1)) / total;
    // Quanto mais alto, mais devagar: o monte vai chegando ao teto aos poucos e nunca passa dele.
    const room = Math.max(0, 1 - snow.pile[i]! / snow.maxPile);
    snow.pile[i] = Math.min(snow.maxPile, snow.pile[i]! + (area * share * room * room) / COL);
  }
}

/** Avança `dt` segundos: os flocos caem e pousam, e o monte se acomoda. */
export function step(snow: Snow, dt: number) {
  snow.time += dt;
  const wind = Math.sin(snow.time * 0.13) * 14 + Math.sin(snow.time * 0.031) * 8;
  const { flakes } = snow;
  for (let i = flakes.length - 1; i >= 0; i--) {
    const f = flakes[i]!;
    if (f.crumb) {
      f.vy = Math.min(f.vy + 420 * dt, 160);
      f.vx *= 1 - Math.min(1, 3 * dt);
      f.x += f.vx * dt;
    } else {
      f.x += (wind * (0.4 + f.r * 0.3) + Math.sin(snow.time * 1.3 + f.phase) * 10) * dt;
    }
    f.y += f.vy * dt;
    if (f.x < -4) f.x += snow.width + 8;
    else if (f.x > snow.width + 4) f.x -= snow.width + 8;
    if (f.y >= pileTop(snow, f.x)) {
      if (f.crumb) {
        addToPile(snow, f.x, f.r * f.r * 6, 1);
        flakes.splice(i, 1);
      } else {
        addToPile(snow, f.x, snow.deposit * (f.r / 1.8) ** 2, 5);
        Object.assign(f, newFlake(snow, -f.r - snow.random() * 20));
      }
    }
  }
  settle(snow, dt);
}

/**
 * O monte desmorona onde a parede passa do ângulo de repouso, um pouco de cada vez, e se alisa bem
 * de leve (SMOOTH): os buracos da vassoura ficam com bordas que escorregam, mas não se fecham.
 */
function settle(snow: Snow, dt: number) {
  const { pile } = snow;
  const d = Math.min(0.4, SMOOTH * dt);
  let prev = pile[0]!;
  for (let i = 1; i < pile.length - 1; i++) {
    const cur = pile[i]!;
    pile[i] = cur + d * 0.5 * (prev + pile[i + 1]! - 2 * cur);
    prev = cur;
  }
  const limit = REPOSE * COL;
  const k = Math.min(0.5, 10 * dt);
  for (let i = 0; i < pile.length - 1; i++) {
    const diff = pile[i]! - pile[i + 1]!;
    const excess = Math.abs(diff) - limit;
    if (excess <= 0) continue;
    const move = excess * 0.5 * k * Math.sign(diff);
    pile[i] = pile[i]! - move;
    pile[i + 1] = pile[i + 1]! + move;
  }
}

function crumb(snow: Snow, x: number, y: number, vx: number) {
  if (snow.flakes.length >= MAX_FLAKES) return;
  const { random } = snow;
  snow.flakes.push({
    x,
    y,
    r: 0.8 + random() * 1.2,
    vx: vx + (random() - 0.5) * 30,
    vy: random() * 30,
    phase: 0,
    crumb: true,
  });
}

/**
 * A vassoura em (x, y), andando `dx` desde a última posição: tira do monte o que está acima do
 * fundo do círculo dela, empurra parte para a frente (um montinho no sentido do movimento) e solta
 * o resto em migalhas que caem. Devolve quanta neve tirou (px²).
 */
export function sweep(snow: Snow, x: number, y: number, dx = 0): number {
  if (y < snow.height - snow.maxPile - BRUSH) return 0;
  let removed = 0;
  const first = Math.max(0, Math.floor((x - BRUSH) / COL));
  const last = Math.min(snow.pile.length - 1, Math.ceil((x + BRUSH) / COL));
  for (let i = first; i <= last; i++) {
    const offset = i * COL - x;
    if (Math.abs(offset) > BRUSH) continue;
    const bottom = y + Math.sqrt(BRUSH * BRUSH - offset * offset);
    const keep = Math.max(0, snow.height - bottom);
    if (snow.pile[i]! > keep) {
      removed += (snow.pile[i]! - keep) * COL;
      snow.pile[i] = keep;
    }
  }
  if (removed <= 0) return 0;
  // Para a frente, no sentido do movimento; parado ou na vertical, metade para cada lado.
  const dir = Math.abs(dx) > 0.5 ? Math.sign(dx) : 0;
  const ahead = removed * PLOW;
  if (dir === 0) {
    addToPile(snow, x - BRUSH - COL, ahead / 2, 1);
    addToPile(snow, x + BRUSH + COL, ahead / 2, 1);
  } else {
    addToPile(snow, x + dir * (BRUSH + COL), ahead, 1);
  }
  const crumbs = Math.min(2, Math.floor((removed - ahead) / 60));
  for (let n = 0; n < crumbs; n++) {
    const side = dir || (snow.random() < 0.5 ? -1 : 1);
    crumb(snow, x + side * BRUSH * (0.6 + snow.random() * 0.4), y, dx * 4);
  }
  return removed;
}

/**
 * O cursor (ou o dedo) foi para (x, y): a vassoura segue o caminho desde a última posição (num
 * movimento rápido, os pontos do meio também varrem).
 */
export function movePointer(snow: Snow, x: number, y: number) {
  const from = snow.cursor ?? { x, y };
  snow.cursor = { x, y };
  const dx = x - from.x;
  const dy = y - from.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (BRUSH / 3)));
  for (let n = 1; n <= steps; n++) {
    sweep(snow, from.x + (dx * n) / steps, from.y + (dy * n) / steps, dx / steps);
  }
}

/** O cursor saiu da tela (ou o dedo levantou): a próxima posição não varre o caminho até ela. */
export function liftPointer(snow: Snow) {
  snow.cursor = null;
}
