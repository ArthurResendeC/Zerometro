// Simulação da neve do Noite Feliz, sem DOM (o canvas fica em snowfall.tsx). Os flocos caem com
// vento e balanço e pousam num monte no pé da tela: um mapa de alturas, uma coluna a cada COL px,
// que só desmorona onde a parede passa do ângulo de repouso (o rastro da vassoura fica nítido).
// O cursor é uma vassoura pequena que empurra a neve para a frente e solta migalhas que caem.
// Rolar o cursor de lado pela neve faz uma bola, que cresce enquanto rola; a bola se pega e se
// arremessa: some fora da tela, para no chão se cai devagar ou se desfaz no monte se cai forte.
// Coordenadas em px CSS, y para baixo; massa de neve em px² (altura × largura no monte).

/** Largura de cada coluna do monte, em px. */
export const COL = 4;
/** Segundos para o monte chegar perto da altura máxima, com a neve caindo sem ninguém varrer. */
const FILL_SECONDS = 180;
/** Raio da vassoura (o cursor), em px. */
export const BRUSH = 14;
/** Inclinação máxima do monte (altura por largura): acima dela, a parede desmorona. */
const REPOSE = 1.1;
/** Quanto o monte se alisa sozinho, por segundo (bem pouco: só tira a aspereza dos pousos). */
const SMOOTH = 0.5;
/** Fração da neve varrida que vai para a frente da vassoura (o resto vira migalha). */
const PLOW = 0.55;
/** Teto de flocos na tela, contando as migalhas. */
const MAX_FLAKES = 360;
/** Caminho rolando de lado pela neve até nascer uma bola, em px. */
const ROLL_START = 48;
const BALL_MIN = 6;
const BALL_MAX = 40;
const MAX_BALLS = 3;
/** Quanto a bola tira do monte por px rolado, por coluna embaixo dela (px de altura). */
const GATHER = 0.22;
const GRAVITY = 1800;
/** Velocidade de queda (px/s) a partir da qual a bola se desfaz ao bater no chão. */
const SPLAT_SPEED = 700;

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
  /** Migalha da vassoura ou de uma bola desfeita: cai, pousa no monte e não volta ao céu. */
  crumb: boolean;
}

type BallState = "rolling" | "resting" | "held" | "flying";

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Neve da bola, em px²; o raio sai dela. */
  mass: number;
  r: number;
  /** Giro, em radianos (para o desenho mostrar que rola). */
  angle: number;
  state: BallState;
  /** Segundos sem o cursor empurrar (rolando, ela para sozinha depois de um tempo). */
  idle: number;
}

interface Sample {
  t: number;
  x: number;
  y: number;
}

export interface Snow {
  width: number;
  height: number;
  /** Altura máxima do monte, em px. */
  maxPile: number;
  /** Altura do monte em cada coluna, em px. */
  pile: Float32Array;
  flakes: Flake[];
  balls: Ball[];
  /** Neve que cada floco pousado acrescenta ao monte, em px² (calibrada por FILL_SECONDS). */
  deposit: number;
  time: number;
  random: () => number;
  /** Última posição do cursor (null quando ele sai ou o dedo levanta). */
  cursor: { x: number; y: number } | null;
  /** Caminho rolado de lado pela neve, para nascer uma bola. */
  roll: number;
  /** Posições recentes da bola segura, para a velocidade do arremesso. */
  samples: Sample[];
  nextBallId: number;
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

/** Quantos flocos cabem numa tela: um a cada ~9000 px², entre 40 e 180. */
function flakeCountFor(width: number, height: number): number {
  return Math.round(Math.min(180, Math.max(40, (width * height) / 9000)));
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
    balls: [],
    deposit: 0,
    time: 0,
    random,
    cursor: null,
    roll: 0,
    samples: [],
    nextBallId: 1,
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

/** O ponto mais alto do monte embaixo de uma bola de raio `r` em `x`: onde ela se apoia. */
function groundUnder(snow: Snow, x: number, r: number): number {
  let top = snow.height;
  for (let i = colAt(snow, x - r * 0.6); i <= colAt(snow, x + r * 0.6); i++) {
    top = Math.min(top, snow.height - snow.pile[i]!);
  }
  return top;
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
    // Perto do teto o monte cresce mais devagar e nunca passa dele.
    const room = 1 - snow.pile[i]! / snow.maxPile;
    snow.pile[i] = Math.min(snow.maxPile, snow.pile[i]! + (area * share * Math.max(0, room)) / COL);
  }
}

const radiusFor = (mass: number) =>
  Math.min(BALL_MAX, Math.max(BALL_MIN, Math.sqrt(mass / Math.PI)));

/** Avança `dt` segundos: os flocos caem e pousam, as bolas andam e o monte se acomoda. */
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
    const ball = snow.balls.find(
      (b) => b.state !== "held" && Math.hypot(f.x - b.x, f.y - b.y) < b.r,
    );
    if (ball && !f.crumb) {
      // A neve que cai na bola fica nela.
      ball.mass += f.r * f.r * 2;
      ball.r = radiusFor(ball.mass);
      Object.assign(f, newFlake(snow, -f.r - snow.random() * 20));
    } else if (f.y >= pileTop(snow, f.x)) {
      if (f.crumb) {
        addToPile(snow, f.x, f.r * f.r * 6, 1);
        flakes.splice(i, 1);
      } else {
        addToPile(snow, f.x, snow.deposit * (f.r / 1.8) ** 2, 5);
        Object.assign(f, newFlake(snow, -f.r - snow.random() * 20));
      }
    }
  }
  stepBalls(snow, dt);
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

/** A bola que o cursor em (x, y) pega para rolar: uma parada ou rolando, logo ao lado dele. */
function ballNear(snow: Snow, x: number, y: number): Ball | undefined {
  return snow.balls.find(
    (b) =>
      (b.state === "rolling" || b.state === "resting") &&
      Math.abs(b.x - x) < b.r + 10 &&
      Math.abs(b.y - y) < b.r + 16,
  );
}

/** Rola a bola `dx` px: ela recolhe a neve de baixo, cresce e gira. */
function rollBall(snow: Snow, ball: Ball, x: number, dx: number) {
  ball.state = "rolling";
  ball.idle = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.x = Math.min(snow.width - ball.r, Math.max(ball.r, x));
  const depth = GATHER * Math.abs(dx);
  let gathered = 0;
  for (let i = colAt(snow, ball.x - ball.r * 0.7); i <= colAt(snow, ball.x + ball.r * 0.7); i++) {
    const take = Math.min(snow.pile[i]!, depth);
    snow.pile[i] = snow.pile[i]! - take;
    gathered += take * COL;
  }
  ball.mass += gathered;
  ball.r = radiusFor(ball.mass);
  ball.angle += dx / ball.r;
  ball.y = groundUnder(snow, ball.x, ball.r) - ball.r;
}

/**
 * O cursor (ou o dedo) foi para (x, y). Passando de lado pela neve, ele rola uma bola (a que está
 * ao lado, ou uma nova depois de ROLL_START px); senão, varre. Com uma bola segura, só a move.
 */
export function movePointer(snow: Snow, x: number, y: number, t: number) {
  const held = snow.balls.find((b) => b.state === "held");
  if (held) {
    dragBall(snow, held, x, y, t);
    snow.cursor = { x, y };
    return;
  }
  const from = snow.cursor ?? { x, y };
  snow.cursor = { x, y };
  const dx = x - from.x;
  const dy = y - from.y;
  // Olha a neve logo à frente da vassoura: a de baixo do cursor ela mesma acabou de varrer.
  const inSnow = y >= pileTop(snow, x + Math.sign(dx) * (BRUSH + COL)) - 8;
  const sideways = Math.abs(dx) > 1.5 * Math.abs(dy) && Math.abs(dx) > 0;

  // Uma bola ao lado é empurrada mesmo acima da neve: o cursor não perde a bola ao subir um pouco.
  const near = sideways ? ballNear(snow, x, y) : undefined;
  if (near) {
    rollBall(snow, near, x, dx);
    return;
  }
  if (inSnow && sideways) {
    snow.roll += Math.abs(dx);
    if (
      snow.roll >= ROLL_START &&
      snow.balls.length < MAX_BALLS &&
      snow.pile[colAt(snow, x)]! > 4
    ) {
      snow.roll = 0;
      const ball: Ball = {
        id: snow.nextBallId++,
        x,
        y,
        vx: 0,
        vy: 0,
        mass: Math.PI * BALL_MIN * BALL_MIN,
        r: BALL_MIN,
        angle: 0,
        state: "rolling",
        idle: 0,
      };
      snow.balls.push(ball);
      rollBall(snow, ball, x, dx);
      return;
    }
  } else if (!inSnow || Math.abs(dy) > Math.abs(dx)) {
    snow.roll = 0;
  }

  // A vassoura segue o caminho: num movimento rápido, os pontos do meio também varrem.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (BRUSH / 3)));
  for (let n = 1; n <= steps; n++) {
    sweep(snow, from.x + (dx * n) / steps, from.y + (dy * n) / steps, dx / steps);
  }
}

/** O cursor saiu da tela (ou o dedo levantou): a próxima posição não varre o caminho até ela. */
export function liftPointer(snow: Snow) {
  snow.cursor = null;
  snow.roll = 0;
}

/** A bola em (x, y), se houver uma ali que dê para pegar (parada, rolando ou caindo). */
export function ballAt(snow: Snow, x: number, y: number): Ball | undefined {
  return snow.balls.find((b) => b.state !== "held" && Math.hypot(b.x - x, b.y - y) <= b.r + 6);
}

/** Pega a bola: até soltar, ela segue o cursor. */
export function grabBall(snow: Snow, ball: Ball, x: number, y: number, t: number) {
  ball.state = "held";
  ball.vx = 0;
  ball.vy = 0;
  snow.samples = [{ t, x, y }];
  snow.cursor = { x, y };
}

function dragBall(snow: Snow, ball: Ball, x: number, y: number, t: number) {
  ball.angle += (x - ball.x) / ball.r;
  ball.x = x;
  ball.y = Math.min(y, groundUnder(snow, x, ball.r) - ball.r);
  snow.samples.push({ t, x, y });
  while (snow.samples.length > 2 && t - snow.samples[0]!.t > 0.1) snow.samples.shift();
}

const clampSpeed = (v: number) => Math.max(-2600, Math.min(2600, v));

/** Solta a bola com a velocidade dos últimos ~100 ms do cursor: ela voa. */
export function releaseBall(snow: Snow, t: number) {
  const ball = snow.balls.find((b) => b.state === "held");
  if (!ball) return;
  const first = snow.samples[0];
  const span = first ? Math.max(t - first.t, 0.016) : 1;
  ball.vx = first && t - first.t < 0.25 ? clampSpeed((ball.x - first.x) / span) : 0;
  ball.vy = first && t - first.t < 0.25 ? clampSpeed((ball.y - first.y) / span) : 0;
  ball.state = "flying";
  snow.samples = [];
}

/** A bola bate no chão com força: vira neve no monte e umas migalhas. */
function splat(snow: Snow, ball: Ball) {
  addToPile(snow, ball.x, ball.mass * 0.9, Math.max(2, Math.round(ball.r / COL) + 1));
  for (let n = 0; n < Math.min(8, Math.round(ball.r / 4)); n++) {
    const side = snow.random() < 0.5 ? -1 : 1;
    crumb(snow, ball.x + side * snow.random() * ball.r, ball.y, side * (20 + snow.random() * 60));
  }
}

function stepBalls(snow: Snow, dt: number) {
  for (let i = snow.balls.length - 1; i >= 0; i--) {
    const ball = snow.balls[i]!;
    if (ball.state === "held") continue;
    if (ball.state === "flying") {
      ball.vy += GRAVITY * dt;
      ball.vx *= 1 - Math.min(1, 0.2 * dt);
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.angle += (ball.vx * dt) / ball.r;
      const gone = ball.x < -ball.r * 2 || ball.x > snow.width + ball.r * 2;
      if (gone || ball.y > snow.height + ball.r * 2) {
        snow.balls.splice(i, 1);
        continue;
      }
      const ground = groundUnder(snow, ball.x, ball.r);
      if (ball.vy > 0 && ball.y + ball.r >= ground) {
        if (ball.vy > SPLAT_SPEED) {
          splat(snow, ball);
          snow.balls.splice(i, 1);
          continue;
        }
        // Pouso macio: para em cima do monte e rola um pouco com o que sobrou da velocidade.
        ball.state = "resting";
        ball.vy = 0;
        ball.vx *= 0.5;
      }
      continue;
    }
    if (ball.state === "rolling") {
      ball.idle += dt;
      if (ball.idle > 0.4) ball.state = "resting";
    }
    if (ball.state === "resting" && Math.abs(ball.vx) > 1) {
      ball.x = Math.min(snow.width - ball.r, Math.max(ball.r, ball.x + ball.vx * dt));
      ball.angle += (ball.vx * dt) / ball.r;
      ball.vx *= Math.exp(-4 * dt);
    }
    // Apoiada no monte: sobe com a neve que cai embaixo dela e desce se varrerem por baixo.
    const target = groundUnder(snow, ball.x, ball.r) - ball.r;
    ball.y += (target - ball.y) * Math.min(1, 12 * dt);
  }
}
