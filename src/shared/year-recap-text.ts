import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";
import { formatMinutes } from "./format";
import { profileTitle } from "./recap-text";
import { pick, type YearQuizId, type YearRecap } from "./year-recap";

// Os textos da retrospectiva do ano que a tela e a imagem do servidor dizem igual: a ordem dos
// slides e as piadas. Cada piada depende dos números (limiares) e, quando há variantes, da semente.

const yearText = (locale: Locale) => sharedText("yearRecap", locale);

const intlOf = (locale: Locale) => (locale === "en" ? "en-US" : "pt-BR");
const utc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

// ---------------------------------------------------------------------------
// Slides

/** Um slide: os do conteúdo ou a pergunta do quiz que vem antes dele. */
export type YearSlide =
  | "intro"
  | "hours"
  | "rhythm"
  | "games"
  | "genres"
  | "discoveries"
  | "trophies"
  | "critic"
  | "shopping"
  | "bracket"
  | "summary"
  | "empty"
  | `quiz-${YearQuizId}`;

function hasYearContent(recap: YearRecap): boolean {
  return recap.totalMinutes > 0 || recap.finished.length > 0 || recap.achievements.unlocked > 0;
}

/**
 * Os slides, na ordem. Cada pergunta do quiz vem logo antes do slide que revela a resposta; um
 * slide sem dados (ou uma pergunta sem dados suficientes) não aparece.
 */
export function yearRecapSlides(recap: YearRecap): YearSlide[] {
  if (!hasYearContent(recap)) return ["empty"];
  const quiz = new Set(recap.quiz.map((q) => q.id));
  const slides: YearSlide[] = ["intro"];
  const ask = (id: YearQuizId) => quiz.has(id) && slides.push(`quiz-${id}`);

  if (recap.totalMinutes > 0) {
    ask("hours");
    slides.push("hours");
    ask("month");
    ask("weekday");
    slides.push("rhythm");
  }
  if (recap.topGames.length > 0) {
    ask("topGame");
    slides.push("games");
  }
  if (recap.topGenres.length > 0) slides.push("genres");
  if (recap.newGames.length > 0 || recap.returningGames.length > 0) slides.push("discoveries");
  if (recap.finished.length > 0 || recap.achievements.unlocked > 0) {
    ask("finished");
    slides.push("trophies");
  }
  if (recap.ratings.count > 0) slides.push("critic");
  if (recap.purchases.games > 0) slides.push("shopping");
  if (recap.candidates.length > 0) slides.push("bracket");
  slides.push("summary");
  return slides;
}

// ---------------------------------------------------------------------------
// Formatação

export function hoursLabel(minutes: number, locale: Locale = DEFAULT_LOCALE): string {
  const hours = Math.round(minutes / 60);
  if (hours < 1) return formatMinutes(minutes);
  return `${new Intl.NumberFormat(intlOf(locale)).format(hours)}h`;
}

/** "março" (mês de 1 a 12). */
export function monthName(month: number, locale: Locale = DEFAULT_LOCALE): string {
  const date = utc(`2026-${String(month).padStart(2, "0")}-01`);
  return new Intl.DateTimeFormat(intlOf(locale), { month: "long", timeZone: "UTC" }).format(date);
}

/** "segunda-feira" (0 = segunda). 05/01/2026 é uma segunda. */
export function weekdayName(weekday: number, locale: Locale = DEFAULT_LOCALE): string {
  const date = utc(`2026-01-${String(5 + weekday).padStart(2, "0")}`);
  return new Intl.DateTimeFormat(intlOf(locale), { weekday: "long", timeZone: "UTC" }).format(date);
}

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

// ---------------------------------------------------------------------------
// Piadas

export function introLine(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string {
  const key = pick(["intro.1", "intro.2", "intro.3"] as const, recap.seed, "intro");
  // Sem as horas: a primeira pergunta do quiz, logo depois, é justamente quantas horas foram.
  return yearText(locale)(key, { year: recap.year });
}

/** Comparação com o ano anterior. */
export function yearComparison(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string {
  const t = yearText(locale);
  const year = recap.year - 1;
  if (recap.previousMinutes === 0) return t("hours.first");
  const diff = Math.round(
    ((recap.totalMinutes - recap.previousMinutes) / recap.previousMinutes) * 100,
  );
  if (diff === 0) return t("hours.same", { year });
  return t(diff > 0 ? "hours.more" : "hours.less", { percent: Math.abs(diff), year });
}

/** Hora → equivalência (voos, temporadas, noites, semanas de trabalho). */
const EQUIVALENCES = [
  { key: "joke.flights", hours: 24 },
  { key: "joke.series", hours: 10 },
  { key: "joke.nights", hours: 8 },
  { key: "joke.workweeks", hours: 40 },
] as const;

export function hoursJoke(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string {
  const t = yearText(locale);
  const hours = recap.totalMinutes / 60;
  // Só as equivalências que dão pelo menos 2 (uma "semana de trabalho" com 12h não tem graça).
  const fitting = EQUIVALENCES.filter((e) => hours / e.hours >= 2);
  if (fitting.length === 0) {
    return t(pick(["joke.hours.tiny.1", "joke.hours.tiny.2"] as const, recap.seed, "tiny"));
  }
  const { key, hours: each } = pick(fitting, recap.seed, "hours");
  return t(key, { count: Math.floor(hours / each) });
}

/** A piada do ritmo: a maior sessão, o período do dia ou o fim de semana. */
export function rhythmJokes(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string[] {
  const t = yearText(locale);
  const jokes: string[] = [];
  const longest = recap.longestSession?.minutes ?? 0;
  if (longest >= 360) jokes.push(t("joke.session.marathon"));
  else if (longest >= 180) jokes.push(t("joke.session.long"));
  else if (longest > 0) jokes.push(t("joke.session.short"));

  const { dayPart, weekendShare } = recap.profile;
  if (dayPart) jokes.push(t(`joke.${dayPart}`));
  else if (profileTitle(recap.profile) && (weekendShare ?? 0) > 0) jokes.push(t("joke.weekend"));
  return jokes;
}

export function gamesJoke(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string | null {
  const t = yearText(locale);
  const top = recap.topGames[0];
  if (!top || recap.totalMinutes === 0 || recap.gamesPlayed < 2) return null;
  const share = top.minutes / recap.totalMinutes;
  if (share >= 0.4) return t("joke.games.loyal", { game: top.name, share: percent(share) });
  if (share < 1 / 3) return t("joke.games.spread");
  return null;
}

export function genresJokes(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string[] {
  const t = yearText(locale);
  const jokes: string[] = [];
  const oldest = recap.oldestGame;
  if (oldest) {
    jokes.push(t("genres.oldest", { game: oldest.name, year: oldest.releaseYear }));
    if (oldest.releaseYear <= recap.year - 15) jokes.push(t("joke.retro"));
  }
  if (recap.releasesPlayed > 0) jokes.push(t("joke.releases", { count: recap.releasesPlayed }));
  return jokes;
}

export function trophiesJoke(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string | null {
  const t = yearText(locale);
  if (recap.finished.length === 0) return recap.totalMinutes > 0 ? t("joke.noFinish") : null;
  const fastest = recap.fastestFinish;
  if (!fastest) return null;
  const values = { game: fastest.game.name, percent: percent(fastest.ratio) };
  if (fastest.ratio <= 0.8) return t("joke.fast", values);
  if (fastest.ratio >= 1.5) return t("joke.slow", values);
  return null;
}

export function criticJoke(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string | null {
  const t = yearText(locale);
  const { average } = recap.ratings;
  if (average === null) return null;
  if (average >= 8) return t("joke.critic.soft");
  if (average <= 5) return t("joke.critic.hard");
  return t("joke.critic.fair");
}

export function shoppingJoke(recap: YearRecap, locale: Locale = DEFAULT_LOCALE): string {
  const t = yearText(locale);
  const bought = recap.purchases.games;
  const finished = recap.finishedSummary.games;
  if (bought >= 3 && bought >= finished * 2) return t("joke.backlog", { bought, finished });
  if (recap.purchases.neverPlayed > 0) return t("joke.pile");
  return t("joke.disciplined");
}

/** O título pelo placar do quiz. */
export function quizVerdict(score: number, total: number, locale: Locale = DEFAULT_LOCALE): string {
  const t = yearText(locale);
  const ratio = total ? score / total : 0;
  if (ratio === 1) return t("quiz.perfect");
  if (ratio >= 0.6) return t("quiz.good");
  if (ratio >= 0.4) return t("quiz.meh");
  return t("quiz.bad");
}

/** Textos simples do catálogo, para quem desenha os slides (web e imagem). */
export function yearRecapText(locale: Locale = DEFAULT_LOCALE) {
  return yearText(locale);
}
