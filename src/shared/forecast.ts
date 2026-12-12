import { z } from "zod";
import { completionRank, ttbByType } from "./completions";
import { addDays, diffInDays, isoDateSchema } from "./dates";
import { type CompletionType, completionTypeSchema, type GameStatus } from "./domain";
import { type LibraryItem, sortQueue } from "./library";

// Previsão do backlog: quanto falta para zerar os jogos escolhidos (Jogando, Próximos e, se
// quiser, os Pausados) no ritmo dos hábitos recentes e, com um prazo, quanto precisaria jogar por
// dia. Função pura, usada pela web (recalcula na hora, offline) e pelo MCP.
//
// O total que falta dividido pelo ritmo dá a data em que tudo termina, seja qual for a divisão
// entre os jogos. A divisão só decide a data de cada jogo: os em andamento recebem a fatia que
// receberam nas últimas semanas e, quando um termina, o próximo da fila entra no lugar dele.

export const forecastStatuses = [
  "playing",
  "backlog",
  "paused",
] as const satisfies readonly GameStatus[];
export const forecastStatusSchema = z.enum(forecastStatuses);
export type ForecastStatus = z.infer<typeof forecastStatusSchema>;
export const DEFAULT_FORECAST_STATUSES: ForecastStatus[] = ["playing", "backlog"];

/** Dias de histórico que formam o hábito (8 semanas, sem contar hoje). */
export const HABIT_DAYS = 56;
/** Para a fatia de cada jogo em andamento: as últimas 4 semanas. */
const SHARE_DAYS = 28;
/** Com menos que isso, o hábito vira uma média só (sem separar os dias da semana). */
const MIN_DAYS_BY_WEEKDAY = 14;
/** Depois disso a previsão para ("mais de 3 anos"). */
const MAX_FORECAST_DAYS = 3 * 365;
/** Quem já passou do tempo estimado sem zerar: conta ao menos isso (ou 10% da estimativa). */
const OVERTIME_MIN_MINUTES = 60;
const OVERTIME_SHARE = 0.1;
/** Jogo em andamento parado nas últimas semanas: recebe ao menos essa parte da fatia média. */
const MIN_SHARE_OF_AVERAGE = 0.25;
/** Limites do plano: acima disso por dia, não é realista. */
const PLAN_MAX_WEEKDAY_MINUTES = 5 * 60;
const PLAN_MAX_WEEKEND_MINUTES = 10 * 60;
/** O peso do fim de semana (quantas vezes um dia útil), no histórico e na escolha. */
export const WEEKEND_WEIGHT_MIN = 0.5;
export const WEEKEND_WEIGHT_MAX = 4;

/** Dias da semana de segunda (0) a domingo (6). */
export const weekdayLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;

// ---------------------------------------------------------------------------
// Contratos

/** Minutos por dia e jogo de `from` até hoje (o servidor monta; a web guarda offline). */
export interface ForecastHistory {
  from: string;
  to: string;
  /** Primeira sessão do usuário: a janela do hábito não começa antes dela. */
  firstPlayedOn: string | null;
  days: { day: string; gameId: number; minutes: number }[];
}

export interface ForecastOptions {
  today: string;
  statuses?: readonly ForecastStatus[];
  deadline?: string;
  weekendWeight?: number;
  goal?: CompletionType;
  exclude?: readonly number[];
}

/** Lista separada por vírgulas na query string (`?statuses=playing,paused`). */
const csvSchema = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (value) =>
      typeof value === "string"
        ? value
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
        : value,
    z.array(item).min(1),
  );

/**
 * `GET /api/stats/forecast`: a previsão já calculada no servidor, para clientes que não rodam a
 * conta (a extensão do Raycast). As mesmas opções do `forecast_backlog` do MCP.
 */
export const forecastQuerySchema = z.object({
  statuses: csvSchema(forecastStatusSchema).optional(),
  goal: completionTypeSchema.optional(),
  deadline: isoDateSchema.optional(),
  weekendWeight: z.coerce.number().min(WEEKEND_WEIGHT_MIN).max(WEEKEND_WEIGHT_MAX).optional(),
  exclude: csvSchema(z.coerce.number().int().positive()).optional(),
});

interface Habit {
  /** Dias de histórico usados (0 sem histórico). */
  days: number;
  /** Minutos por dia, de segunda a domingo, nos jogos que não são Sem fim. */
  perWeekday: number[];
  dailyAverage: number;
  weekdayAverage: number;
  weekendAverage: number;
  /** Fim de semana ÷ dia útil no histórico (o padrão do plano). */
  weekendWeight: number;
  /** Pouco histórico: a mesma média para todos os dias. */
  sparse: boolean;
}

/** Tempo que foi para jogos Sem fim: fica fora do ritmo do backlog. */
interface EndlessDrain {
  gameId: number;
  igdbId: number;
  name: string;
  coverImageId: string | null;
  /** Média por dia na janela do hábito. */
  minutesPerDay: number;
}

type EstimateSource = "igdb" | "hours";

export interface ForecastGame {
  gameId: number;
  igdbId: number;
  name: string;
  coverImageId: string | null;
  status: ForecastStatus;
  /** Posição na fila de Próximos (1 = o próximo); null fora da fila. */
  queueRank: number | null;
  minutesPlayed: number;
  /** A meta em minutos (do IGDB ou as horas escolhidas). */
  targetMinutes: number;
  remainingMinutes: number;
  source: EstimateSource;
  /** Já passou do tempo estimado sem zerar: conta um resto mínimo. */
  overtime: boolean;
  /** Jogado nas últimas 4 semanas (a fatia dele no ritmo). */
  recentMinutes: number;
  /** Quando um jogo da fila (ou pausado) entra no lugar de um que terminou; null nos em andamento. */
  startOn: string | null;
  /** Quando termina no ritmo atual; null se passar de 3 anos ou sem ritmo. */
  finishOn: string | null;
}

interface ForecastSkipped {
  gameId: number;
  igdbId: number;
  name: string;
  coverImageId: string | null;
  status: ForecastStatus;
  queueRank: number | null;
}

interface ForecastFinish {
  /** Quando termina tudo; null sem ritmo ou se passar de 3 anos. */
  on: string | null;
  /** Dias a partir de hoje (hoje = 1). */
  days: number | null;
}

export type PlanLevel = "no_ritmo" | "acelerar" | "puxado" | "inviavel";

export interface ForecastPlan {
  deadline: string;
  /** Dias de hoje até o prazo, os dois inclusos. */
  days: number;
  weekdays: number;
  weekendDays: number;
  weekendWeight: number;
  /** O peso veio do histórico (não foi escolhido). */
  weekendWeightFromHabit: boolean;
  weekdayMinutes: number;
  weekendMinutes: number;
  /** O plano de segunda a domingo (para comparar com `habit.perWeekday`). */
  perWeekday: number[];
  /** Quanto o hábito daria até o prazo. */
  habitMinutes: number;
  /** Plano ÷ hábito (null sem hábito). */
  intensity: number | null;
  level: PlanLevel;
  /** Os jogos que terminam até o prazo no ritmo atual. */
  fitsByHabit: number[];
}

export interface BacklogForecast {
  today: string;
  statuses: ForecastStatus[];
  goal: CompletionType | null;
  /** Os jogos na conta: os em andamento, depois a fila. */
  games: ForecastGame[];
  /** Sem estimativa de tempo (sem tempo do IGDB e sem meta em horas). */
  unknown: ForecastSkipped[];
  /** Tirados da conta pelo usuário. */
  excluded: ForecastSkipped[];
  totalRemainingMinutes: number;
  habit: Habit;
  endless: EndlessDrain[];
  /** Quanto o Sem fim tira por dia, somado. */
  endlessMinutesPerDay: number;
  /** No ritmo do hábito; otimista e pessimista pelas semanas boas e fracas. */
  finish: ForecastFinish;
  optimistic: ForecastFinish;
  pessimistic: ForecastFinish;
  /** Se o tempo dos jogos Sem fim fosse para o backlog (null sem Sem fim no histórico). */
  withoutEndless: ForecastFinish | null;
  plan: ForecastPlan | null;
}

// ---------------------------------------------------------------------------
// Estimativa de cada jogo

type Target =
  | { kind: "done" }
  | { kind: "unknown" }
  | { kind: "ok"; minutes: number; source: EstimateSource };

/**
 * A meta do jogo em minutos: as horas escolhidas, o tempo do IGDB da meta (as conquistas valem o
 * 100%) ou, com `goal`, o tempo dessa meta para todos (menos quem tem meta em horas).
 */
export function forecastTarget(item: LibraryItem, goal?: CompletionType): Target {
  if (item.progressGoal === "hours") {
    if (item.progressDone) return { kind: "done" };
    return item.progressTargetMinutes
      ? { kind: "ok", minutes: item.progressTargetMinutes, source: "hours" }
      : { kind: "unknown" };
  }
  const type: CompletionType | null =
    goal ??
    (item.progressGoal === "achievements"
      ? "full"
      : item.progressGoal === "none"
        ? null
        : item.progressGoal);
  if (type === null) return { kind: "unknown" };
  const reached = item.completion && completionRank(item.completion.best) >= completionRank(type);
  // Sem `goal`, a meta da barra decide (conquistas: todas desbloqueadas).
  if (goal ? reached : item.progressDone || reached) return { kind: "done" };
  const seconds =
    item.progressGoal === "achievements" && !goal
      ? (item.timeToBeat?.completeSec ?? item.timeToBeat?.extraSec)
      : item.timeToBeat?.[ttbByType[type]];
  return seconds
    ? { kind: "ok", minutes: Math.round(seconds / 60), source: "igdb" }
    : { kind: "unknown" };
}

function remainingOf(target: number, played: number): { minutes: number; overtime: boolean } {
  const left = target - played;
  if (left > 0) return { minutes: left, overtime: false };
  return {
    minutes: Math.max(OVERTIME_MIN_MINUTES, Math.round(target * OVERTIME_SHARE)),
    overtime: true,
  };
}

// ---------------------------------------------------------------------------
// Hábito

/** Dia da semana de segunda (0) a domingo (6). */
export function weekdayOf(isoDate: string): number {
  return (new Date(`${isoDate}T00:00:00Z`).getUTCDay() + 6) % 7;
}

const isWeekend = (weekday: number) => weekday >= 5;

interface HabitData {
  habit: Habit;
  /** Minutos do backlog (fora do Sem fim) em cada semana completa da janela. */
  weeklyTotals: number[];
  endless: EndlessDrain[];
  /** Jogado hoje fora do Sem fim (já desconta do dia de hoje). */
  todayMinutes: number;
  todayEndlessMinutes: number;
  /** Por jogo, nas últimas 4 semanas. */
  recentByGame: Map<number, number>;
}

function buildHabit(
  items: readonly LibraryItem[],
  history: ForecastHistory,
  today: string,
): HabitData {
  const endlessItems = new Map(
    items.filter((i) => i.status === "endless").map((i) => [i.gameId, i]),
  );
  const yesterday = addDays(today, -1);
  const start = [addDays(today, -HABIT_DAYS), history.from, history.firstPlayedOn ?? today].reduce(
    (a, b) => (a > b ? a : b),
  );
  const days = start <= yesterday ? diffInDays(start, yesterday) + 1 : 0;

  const byDay = new Map<string, number>();
  const endlessByGame = new Map<number, number>();
  const recentByGame = new Map<number, number>();
  const recentFrom = addDays(today, -SHARE_DAYS);
  let todayMinutes = 0;
  let todayEndlessMinutes = 0;
  for (const { day, gameId, minutes } of history.days) {
    const endless = endlessItems.has(gameId);
    if (day === today) {
      if (endless) todayEndlessMinutes += minutes;
      else todayMinutes += minutes;
      continue;
    }
    if (day < start || day > yesterday) continue;
    if (day >= recentFrom) recentByGame.set(gameId, (recentByGame.get(gameId) ?? 0) + minutes);
    if (endless) endlessByGame.set(gameId, (endlessByGame.get(gameId) ?? 0) + minutes);
    else byDay.set(day, (byDay.get(day) ?? 0) + minutes);
  }

  const total = [...byDay.values()].reduce((a, b) => a + b, 0);
  const dailyAverage = days > 0 ? total / days : 0;
  const sparse = days < MIN_DAYS_BY_WEEKDAY;
  const sums = Array<number>(7).fill(0);
  const counts = Array<number>(7).fill(0);
  for (let i = 0; i < days; i++) {
    const day = addDays(start, i);
    const weekday = weekdayOf(day);
    sums[weekday]! += byDay.get(day) ?? 0;
    counts[weekday]! += 1;
  }
  const perWeekday = sums.map((sum, w) =>
    sparse || counts[w] === 0 ? dailyAverage : sum / counts[w]!,
  );
  const weekdayAverage = mean(perWeekday.slice(0, 5));
  const weekendAverage = mean(perWeekday.slice(5));
  const weekendWeight =
    weekdayAverage > 0
      ? clamp(round1(weekendAverage / weekdayAverage), WEEKEND_WEIGHT_MIN, WEEKEND_WEIGHT_MAX)
      : weekendAverage > 0
        ? WEEKEND_WEIGHT_MAX
        : 1;

  // Semanas completas de 7 dias, contando de ontem para trás.
  const weeklyTotals: number[] = [];
  for (let end = yesterday; diffInDays(start, end) >= 6; end = addDays(end, -7)) {
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += byDay.get(addDays(end, -i)) ?? 0;
    weeklyTotals.push(sum);
  }

  const endless = [...endlessByGame]
    .map(([gameId, minutes]) => {
      const item = endlessItems.get(gameId)!;
      return {
        gameId,
        igdbId: item.igdbId,
        name: item.name,
        coverImageId: item.coverImageId,
        minutesPerDay: days > 0 ? minutes / days : 0,
      };
    })
    .filter((e) => e.minutesPerDay > 0)
    .toSorted((a, b) => b.minutesPerDay - a.minutesPerDay);

  return {
    habit: {
      days,
      perWeekday,
      dailyAverage,
      weekdayAverage,
      weekendAverage,
      weekendWeight,
      sparse,
    },
    weeklyTotals,
    endless,
    todayMinutes,
    todayEndlessMinutes,
    recentByGame,
  };
}

/** Semana fraca e semana boa (1º e 3º quartis) em relação à média; sem semanas, ±25%. */
function rangeFactors(weeklyTotals: number[], dailyAverage: number): [low: number, high: number] {
  const weekly = dailyAverage * 7;
  if (weeklyTotals.length < 3 || weekly <= 0) return [0.75, 1.25];
  const sorted = weeklyTotals.toSorted((a, b) => a - b);
  const low = Math.max(0.25, Math.min(1, quantile(sorted, 0.25) / weekly));
  const high = Math.max(1, quantile(sorted, 0.75) / weekly);
  return [low, high];
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function quantile(sorted: number[], q: number): number {
  const position = (sorted.length - 1) * q;
  const base = Math.floor(position);
  const next = sorted[base + 1] ?? sorted[base]!;
  return sorted[base]! + (next - sorted[base]!) * (position - base);
}

// ---------------------------------------------------------------------------
// Simulação dia a dia

interface SimGame {
  gameId: number;
  remaining: number;
  weight: number;
}

interface Simulation {
  finish: ForecastFinish;
  byGame: Map<number, string>;
  /** Quando cada um da fila entrou. */
  startedOn: Map<number, string>;
}

/**
 * Distribui o tempo de cada dia entre os jogos em andamento (`slots` de cada vez), pelo peso de
 * cada um. Quem termina devolve a sobra para os outros no mesmo dia, e o próximo da fila entra.
 */
function simulate(
  active: readonly SimGame[],
  queue: readonly SimGame[],
  slots: number,
  capacity: (day: string, index: number) => number,
  today: string,
): Simulation {
  const running = active.map((g) => ({ ...g }));
  const waiting = queue.map((g) => ({ ...g }));
  const byGame = new Map<number, string>();
  const startedOn = new Map<number, string>();
  const total = running.length + waiting.length;
  if (total === 0) return { finish: { on: today, days: 0 }, byGame, startedOn };

  for (let index = 0; index < MAX_FORECAST_DAYS; index++) {
    const day = addDays(today, index);
    let left = capacity(day, index);
    while (left > 1e-6) {
      while (running.length < slots && waiting.length > 0) {
        const next = waiting.shift()!;
        startedOn.set(next.gameId, day);
        running.push(next);
      }
      if (running.length === 0) break;
      const weights = running.reduce((sum, g) => sum + g.weight, 0);
      const finishing = running.filter((g) => (left * g.weight) / weights >= g.remaining - 1e-6);
      if (finishing.length === 0) {
        for (const g of running) g.remaining -= (left * g.weight) / weights;
        left = 0;
        break;
      }
      // Quem termina leva só o que falta; a sobra volta para a próxima rodada do mesmo dia.
      for (const g of finishing) {
        left -= g.remaining;
        byGame.set(g.gameId, day);
        running.splice(running.indexOf(g), 1);
      }
    }
    if (byGame.size === total) return { finish: { on: day, days: index + 1 }, byGame, startedOn };
  }
  return { finish: { on: null, days: null }, byGame, startedOn };
}

// ---------------------------------------------------------------------------
// Previsão

export function forecastBacklog(
  items: readonly LibraryItem[],
  history: ForecastHistory,
  options: ForecastOptions,
): BacklogForecast {
  const { today, goal } = options;
  const statuses = [...(options.statuses ?? DEFAULT_FORECAST_STATUSES)];
  const exclude = new Set(options.exclude ?? []);
  const data = buildHabit(items, history, today);
  const { habit } = data;

  const queueRank = new Map(sortQueue(items).map((item, i) => [item.gameId, i + 1]));
  const inScope = items.filter((i) => (statuses as GameStatus[]).includes(i.status));
  // Em andamento pelo mais jogado nas últimas semanas; depois a fila; depois os pausados.
  const recent = (i: LibraryItem) => data.recentByGame.get(i.gameId) ?? 0;
  const ordered = [
    ...inScope
      .filter((i) => i.status === "playing")
      .toSorted((a, b) => recent(b) - recent(a) || a.name.localeCompare(b.name)),
    ...inScope
      .filter((i) => i.status === "backlog")
      .toSorted((a, b) => queueRank.get(a.gameId)! - queueRank.get(b.gameId)!),
    ...inScope
      .filter((i) => i.status === "paused")
      .toSorted((a, b) => (b.lastPlayedOn ?? "").localeCompare(a.lastPlayedOn ?? "")),
  ];

  const skipped = (i: LibraryItem): ForecastSkipped => ({
    gameId: i.gameId,
    igdbId: i.igdbId,
    name: i.name,
    coverImageId: i.coverImageId,
    status: i.status as ForecastStatus,
    queueRank: queueRank.get(i.gameId) ?? null,
  });
  const games: Omit<ForecastGame, "startOn" | "finishOn">[] = [];
  const unknown: ForecastSkipped[] = [];
  const excluded: ForecastSkipped[] = [];
  for (const item of ordered) {
    const target = forecastTarget(item, goal);
    if (target.kind === "done") continue;
    if (target.kind === "unknown") {
      unknown.push(skipped(item));
      continue;
    }
    if (exclude.has(item.gameId)) {
      excluded.push(skipped(item));
      continue;
    }
    const remaining = remainingOf(target.minutes, item.minutesPlayed);
    games.push({
      ...skipped(item),
      minutesPlayed: item.minutesPlayed,
      targetMinutes: target.minutes,
      remainingMinutes: remaining.minutes,
      source: target.source,
      overtime: remaining.overtime,
      recentMinutes: recent(item),
    });
  }
  const totalRemainingMinutes = games.reduce((sum, g) => sum + g.remainingMinutes, 0);

  // Os em andamento entram já com a fatia das últimas semanas; os da fila entram com a média.
  const active = games.filter((g) => g.status === "playing");
  const averageWeight =
    active.length > 0 ? active.reduce((s, g) => s + g.recentMinutes, 0) / active.length : 0;
  const floor = averageWeight > 0 ? averageWeight * MIN_SHARE_OF_AVERAGE : 1;
  const toSim = (g: (typeof games)[number]): SimGame => ({
    gameId: g.gameId,
    remaining: g.remainingMinutes,
    weight: g.status === "playing" ? Math.max(g.recentMinutes, floor) : averageWeight || 1,
  });
  const playingOverall = items.filter(
    (i) => i.status === "playing" && forecastTarget(i).kind === "ok",
  ).length;
  const slots = Math.max(1, active.length || playingOverall);
  const run = (factor: number, extraPerDay = 0) =>
    simulate(
      active.map(toSim),
      games.filter((g) => g.status !== "playing").map(toSim),
      slots,
      (day, index) => {
        const base = habit.perWeekday[weekdayOf(day)]! * factor + extraPerDay;
        // Hoje: o que já foi jogado sai do dia (e já saiu do que falta).
        return index === 0
          ? Math.max(0, base - data.todayMinutes - (extraPerDay > 0 ? data.todayEndlessMinutes : 0))
          : base;
      },
      today,
    );

  const expected = run(1);
  const [low, high] = rangeFactors(data.weeklyTotals, habit.dailyAverage);
  const endlessMinutesPerDay = data.endless.reduce((s, e) => s + e.minutesPerDay, 0);

  return {
    today,
    statuses,
    goal: goal ?? null,
    games: games.map((g) => ({
      ...g,
      startOn: g.status === "playing" ? null : (expected.startedOn.get(g.gameId) ?? null),
      finishOn: expected.byGame.get(g.gameId) ?? null,
    })),
    unknown,
    excluded,
    totalRemainingMinutes,
    habit,
    endless: data.endless,
    endlessMinutesPerDay,
    finish: expected.finish,
    optimistic: run(high).finish,
    pessimistic: run(low).finish,
    withoutEndless: endlessMinutesPerDay > 0 ? run(1, endlessMinutesPerDay).finish : null,
    plan: options.deadline
      ? buildPlan(options.deadline, options.weekendWeight, totalRemainingMinutes, habit, today, {
          byGame: expected.byGame,
          gameIds: games.map((g) => g.gameId),
          todayMinutes: data.todayMinutes,
        })
      : null,
  };
}

/**
 * O plano até o prazo: o total dividido entre os dias, com o fim de semana valendo `weight` dias
 * úteis. Hoje entra como um dia inteiro (o já jogado hoje já saiu do que falta).
 */
function buildPlan(
  deadline: string,
  chosenWeight: number | undefined,
  total: number,
  habit: Habit,
  today: string,
  context: { byGame: Map<number, string>; gameIds: number[]; todayMinutes: number },
): ForecastPlan {
  const days = Math.max(1, diffInDays(today, deadline) + 1);
  let weekendDays = 0;
  let habitMinutes = 0;
  for (let i = 0; i < days; i++) {
    const day = addDays(today, i);
    if (isWeekend(weekdayOf(day))) weekendDays++;
    habitMinutes += habit.perWeekday[weekdayOf(day)]!;
  }
  habitMinutes = Math.max(0, habitMinutes - context.todayMinutes);
  const weekdays = days - weekendDays;
  const weight = chosenWeight ?? habit.weekendWeight;
  const unit = total / (weekdays + weekendDays * weight);
  const weekdayMinutes = weekdays > 0 ? unit : 0;
  const weekendMinutes = weekendDays > 0 ? unit * weight : 0;
  const intensity = habitMinutes > 0 ? total / habitMinutes : null;
  const level: PlanLevel =
    weekdayMinutes > PLAN_MAX_WEEKDAY_MINUTES || weekendMinutes > PLAN_MAX_WEEKEND_MINUTES
      ? "inviavel"
      : intensity !== null && intensity <= 1
        ? "no_ritmo"
        : intensity !== null && intensity <= 1.5
          ? "acelerar"
          : "puxado";
  return {
    deadline,
    days,
    weekdays,
    weekendDays,
    weekendWeight: weight,
    weekendWeightFromHabit: chosenWeight === undefined,
    weekdayMinutes,
    weekendMinutes,
    perWeekday: weekdayLabels.map((_, w) => (isWeekend(w) ? unit * weight : unit)),
    habitMinutes,
    intensity,
    level,
    fitsByHabit: context.gameIds.filter((id) => {
      const on = context.byGame.get(id);
      return on !== undefined && on <= deadline;
    }),
  };
}

export const planLevelLabels: Record<PlanLevel, string> = {
  no_ritmo: "Cabe no seu ritmo",
  acelerar: "Dá, acelerando um pouco",
  puxado: "Puxado: bem acima do seu ritmo",
  inviavel: "Não é realista",
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
