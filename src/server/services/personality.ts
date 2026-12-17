import { roundScore } from "../../shared/ratings";
import { addDays } from "../../shared/dates";
import type { Locale } from "../../shared/i18n";
import type { LibraryItem } from "../../shared/library";
import {
  computePersonality,
  type GamerPersonality,
  type PersonalitySignals,
} from "../../shared/personality";
import type { UserScope } from "./infra/context";
import { bestStreakDays, closedSessions, minutesByDay, spreadOverHours, weekdayOf } from "./stats";

// Os sinais da personalidade de gamer (veja shared/personality.ts): a biblioteca inteira para o
// gosto (horas por jogo, com o tempo de antes e a Steam) e as sessões do último ano para o ritmo.

/** Abaixo disso de tempo cronometrado (ou registrado) no ano, o ritmo não diz nada. */
const MIN_TIMED_MINUTES = 600;
const MIN_YEAR_MINUTES = 1200;
const MIN_SESSIONS = 10;
const RECENT_DAYS = 90;
const LONG_GAME_SEC = 40 * 3600;
const SHORT_GAME_SEC = 10 * 3600;
const RETRO_YEARS = 10;
const MULTIPLAYER_MODES = new Set([
  "Multiplayer",
  "Co-operative",
  "Split screen",
  "Massively Multiplayer Online (MMO)",
  "Battle Royale",
]);

/** Sinais que um amigo pode não compartilhar (notas, compras, ritmo): saem da conta. */
type HiddenSignals = ReadonlySet<"ratings" | "purchases" | "rhythm">;

export interface PersonalityOptions {
  today: string;
  timeZone: string;
  hidden?: HiddenSignals;
  /** Idioma dos textos (sem ele, português). */
  locale?: Locale;
}

/** A personalidade a partir da biblioteca (já carregada) e das sessões. */
export function getPersonality(
  scope: UserScope,
  library: LibraryItem[],
  options: PersonalityOptions,
): GamerPersonality {
  const signals = personalitySignals(scope, library, options);
  return computePersonality(
    options.hidden ? redact(signals, options.hidden) : signals,
    options.locale,
  );
}

/** Tira os sinais escondidos: os arquétipos que dependem deles não aparecem. */
function redact(signals: PersonalitySignals, hidden: HiddenSignals): PersonalitySignals {
  return {
    ...signals,
    ...(hidden.has("ratings") && { ratings: null }),
    ...(hidden.has("purchases") && { purchases: null }),
    ...(hidden.has("rhythm") && { rhythm: null, weekendShare: null, medianSessionMinutes: null }),
  };
}

function personalitySignals(
  scope: UserScope,
  library: LibraryItem[],
  { today, timeZone }: Omit<PersonalityOptions, "hidden">,
): PersonalitySignals {
  const started = library.filter((i) => i.minutesPlayed > 0 || isFinished(i));
  const finished = started.filter(isFinished);
  const totalMinutes = sum(started.map((i) => i.minutesPlayed));
  const top = started.toSorted((a, b) => b.minutesPlayed - a.minutesPlayed)[0];

  // Retrô e lançamento: pela data em que começou a jogar (sem ela, o jogo fica de fora).
  const dated = started.filter((i) => playedYear(i) !== null);

  const withLength = started.filter((i) => length(i) !== null);
  const finishedWithLength = finished.filter((i) => length(i) !== null);
  const withAchievements = started.filter((i) => (i.achievements?.total ?? 0) > 0);
  const rated = library.filter((i) => i.rating !== null);
  const priced = library.filter(
    (i) => i.purchase?.pricePaidCents != null && !i.purchase.viaSubscription,
  );

  return {
    gamesStarted: started.length,
    gamesFinished: finished.length,
    fullCompletions: started.filter((i) => i.completion?.best === "full").length,
    totalMinutes,
    topGame:
      top && totalMinutes > 0 ? { name: top.name, share: top.minutesPlayed / totalMinutes } : null,
    indieShare: share(started, (i) => i.genres.includes("Indie")),
    multiplayerShare: share(started, isMultiplayer),
    retroShare: share(dated, (i) => i.emulatedOn !== null || age(i) >= RETRO_YEARS),
    freshShare: share(dated, (i) => i.emulatedOn === null && age(i) <= 1),
    longGameShare:
      withLength.length >= 3 ? share(withLength, (i) => length(i)! >= LONG_GAME_SEC) : null,
    shortFinished:
      finishedWithLength.length > 0
        ? {
            share:
              finishedWithLength.filter((i) => length(i)! <= SHORT_GAME_SEC).length /
              finishedWithLength.length,
            count: finishedWithLength.length,
          }
        : null,
    ...genreSpread(started),
    achievements:
      withAchievements.length > 0
        ? {
            games: withAchievements.length,
            avgUnlocked: avg(
              withAchievements.map((i) => i.achievements!.unlocked / i.achievements!.total),
            ),
            perfect: withAchievements.filter(
              (i) => i.achievements!.unlocked === i.achievements!.total,
            ).length,
          }
        : null,
    ratings:
      rated.length > 0
        ? {
            count: rated.length,
            average: roundScore(avg(rated.map((i) => i.rating!))),
          }
        : null,
    backlog: library.filter((i) => i.status === "backlog").length,
    purchases:
      priced.length > 0
        ? {
            count: priced.length,
            avgCents: Math.round(avg(priced.map((i) => i.purchase!.pricePaidCents!))),
          }
        : null,
    ...rhythmSignals(scope, today, timeZone),
    bestStreakDays: bestStreakDays(scope),
  };
}

function rhythmSignals(scope: UserScope, today: string, timeZone: string) {
  const yearAgo = addDays(today, -364);
  const recent = minutesByDay(scope, addDays(today, -(RECENT_DAYS - 1)), today);
  const daily = minutesByDay(scope, yearAgo, today);
  const yearMinutes = sum([...daily.values()]);
  const weekend = sum([...daily].filter(([day]) => weekdayOf(day) >= 5).map(([, m]) => m));

  const sessions = closedSessions(scope, yearAgo, today);
  const hours = Array.from({ length: 24 }, () => 0);
  for (const row of sessions) {
    if (row.startedAt && row.endedAt) {
      spreadOverHours(new Date(row.startedAt), new Date(row.endedAt), timeZone, hours);
    }
  }
  const timed = sum(hours);
  const part = (from: number, to: number) => sum(hours.slice(from, to)) / timed;
  const lengths = sessions.map((s) => s.minutes).toSorted((a, b) => a - b);

  return {
    recentDailyMinutes: Math.round(sum([...recent.values()]) / RECENT_DAYS),
    rhythm:
      timed >= MIN_TIMED_MINUTES
        ? {
            timedMinutes: Math.round(timed),
            dawnShare: part(0, 6),
            morningShare: part(6, 12),
            nightShare: part(18, 24),
          }
        : null,
    weekendShare: yearMinutes >= MIN_YEAR_MINUTES ? weekend / yearMinutes : null,
    medianSessionMinutes:
      lengths.length >= MIN_SESSIONS ? lengths[Math.floor(lengths.length / 2)]! : null,
  };
}

/**
 * Quantos gêneros e quão espalhadas as horas estão entre eles: a entropia das horas (um jogo
 * com vários gêneros reparte as horas entre eles), de 0 (um gênero só) a 1 (todos iguais).
 */
function genreSpread(items: LibraryItem[]): { genreCount: number; genreSpread: number } {
  const minutes = new Map<string, number>();
  for (const item of items) {
    for (const genre of item.genres) {
      minutes.set(genre, (minutes.get(genre) ?? 0) + item.minutesPlayed / item.genres.length);
    }
  }
  const total = sum([...minutes.values()]);
  if (minutes.size < 2 || total === 0) return { genreCount: minutes.size, genreSpread: 0 };
  const entropy = -sum(
    [...minutes.values()].filter((m) => m > 0).map((m) => (m / total) * Math.log(m / total)),
  );
  return { genreCount: minutes.size, genreSpread: entropy / Math.log(minutes.size) };
}

function isFinished(item: LibraryItem): boolean {
  return item.completion !== null || item.status === "finished";
}

function isMultiplayer(item: LibraryItem): boolean {
  if (item.status === "endless") return true;
  return (
    !item.gameModes.includes("Single player") &&
    item.gameModes.some((mode) => MULTIPLAYER_MODES.has(mode))
  );
}

/** Ano em que começou a jogar (a primeira sessão ou o "comecei" informado). */
function playedYear(item: LibraryItem): number | null {
  const date = item.firstPlayedOn ?? item.startedAt;
  return date ? Number(date.slice(0, 4)) : null;
}

/** Idade do jogo quando começou a jogar (em anos; sem ano de lançamento, nem novo nem velho). */
function age(item: LibraryItem): number {
  const played = playedYear(item);
  return played === null || item.releaseYear === null ? Number.NaN : played - item.releaseYear;
}

/** Duração do IGDB/HLTB em segundos: história + extras, ou só a história. */
function length(item: LibraryItem): number | null {
  return item.timeToBeat?.extraSec ?? item.timeToBeat?.mainSec ?? null;
}

/** Fatia das horas dos itens que passam no filtro (0 sem horas). */
function share(items: LibraryItem[], test: (item: LibraryItem) => boolean): number {
  const total = sum(items.map((i) => i.minutesPlayed));
  return total > 0 ? sum(items.filter(test).map((i) => i.minutesPlayed)) / total : 0;
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

function avg(values: number[]): number {
  return values.length > 0 ? sum(values) / values.length : 0;
}
