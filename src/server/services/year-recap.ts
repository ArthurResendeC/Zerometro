import { roundScore } from "../../shared/ratings";
import { sql } from "drizzle-orm";
import type { TopGame } from "../../shared/stats";
import {
  currentYearOpen,
  type HoursRange,
  latestRecapYear,
  seededRandom,
  seedOf,
  YEAR_CANDIDATES_MAX,
  YEAR_CANDIDATES_PLAYED_POOL,
  YEAR_CANDIDATES_TOP_PLAYED,
  type YearCandidate,
  type YearQuizQuestion,
  type YearRecap,
} from "../../shared/year-recap";
import type { UserScope } from "./infra/context";
import {
  bestDay,
  eachDay,
  isFirstTime,
  longestRun,
  periodAchievements,
  periodGames,
  profile,
  returningGames,
  toRecapGame,
} from "./recap";
import {
  activeYears,
  finishedInPeriod,
  genreStats,
  getRecords,
  longestSession,
  minutesByDay,
  weekdayOf,
} from "./stats";
import { getYearAward } from "./year-awards";

// A retrospectiva do ano (veja shared/year-recap.ts). Reaproveita as contas do recap da semana e
// do mês e das estatísticas; aqui ficam só as do ano: meses, plataformas, compras, notas, o quiz e
// os candidatos ao jogo do ano.

const TOP_GAMES = 10;
const TOP_GENRES = 5;
const TOP_PLATFORMS = 5;
const QUIZ_OPTIONS = 4;
/** Dias jogados a partir dos quais o dia da semana favorito diz alguma coisa. */
const WEEKDAY_MIN_PLAYED_DAYS = 7;

interface YearRecapOptions {
  today: string;
  timeZone: string;
  /** Sem ano, o mais recente aberto. */
  year?: number;
}

/** Os anos com a retrospectiva aberta e algo para mostrar, do mais recente ao mais antigo. */
export function recapYears(scope: UserScope, today: string): number[] {
  const latest = latestRecapYear(today);
  const current = Number(today.slice(0, 4));
  return activeYears(scope, current).filter(
    (year) => year <= latest && (year < current || currentYearOpen(today)),
  );
}

/** O ano pedido, se aberto; senão (ou sem ano), o mais recente aberto. */
function resolveYear(today: string, year?: number): number {
  const latest = latestRecapYear(today);
  return year && year <= latest ? year : latest;
}

export function getYearRecap(scope: UserScope, options: YearRecapOptions): YearRecap {
  const { today, timeZone } = options;
  const year = resolveYear(today, options.year);
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const seed = seedOf(`${scope.userId}:${year}`);

  const daily = minutesByDay(scope, from, to);
  const days = eachDay(from, to).map((day) => ({ date: day, minutes: daily.get(day) ?? 0 }));
  const totalMinutes = days.reduce((sum, d) => sum + d.minutes, 0);
  const previousMinutes = [
    ...minutesByDay(scope, `${year - 1}-01-01`, `${year - 1}-12-31`).values(),
  ].reduce((sum, m) => sum + m, 0);

  const months = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, minutes: 0 }));
  const weekdays = Array.from({ length: 7 }, () => 0);
  for (const { date, minutes } of days) {
    months[Number(date.slice(5, 7)) - 1]!.minutes += minutes;
    weekdays[weekdayOf(date)]! += minutes;
  }

  const games = periodGames(scope, from, to);
  const { finished, summary, byMonth } = finishedInPeriod(scope, from, to);
  const records = getRecords(scope, { today, year });
  const award = getYearAward(scope, year);

  const recap: Omit<YearRecap, "quiz" | "candidates"> = {
    year,
    from,
    to,
    today,
    inProgress: to >= today,
    years: recapYears(scope, today),
    seed,

    totalMinutes,
    previousMinutes,
    sessions: games.reduce((sum, g) => sum + g.sessions, 0),
    playedDays: daily.size,
    daysInYear: days.length,
    longestRun: longestRun(days),
    months,
    bestMonth: best(months, (m) => m.minutes),
    favoriteWeekday: best(
      weekdays.map((minutes, weekday) => ({ weekday, minutes })),
      (w) => w.minutes,
    ),

    gamesPlayed: games.length,
    topGames: games.slice(0, TOP_GAMES).map(toRecapGame),
    topGenres: genreStats(scope, from, to).slice(0, TOP_GENRES),
    platforms: platforms(scope, from, to),
    newGames: games.filter((g) => isFirstTime(g)).map(toRecapGame),
    returningGames: returningGames(games),
    firstGame: firstGame(scope, from, to),
    ...releases(scope, games, year),

    bestDay: bestDay(days),
    bestWeek: records.bestWeek,
    longestSession: longestSession(scope, from, to),

    finished: finished.map(({ undatedMinutes: _undated, ...game }) => game),
    finishedSummary: summary,
    finishedByMonth: Array.from(
      { length: 12 },
      (_, i) => byMonth.get(`${year}-${String(i + 1).padStart(2, "0")}`)?.size ?? 0,
    ),
    fastestFinish: fastestFinish(finished),

    ratings: yearRatings(scope, year),
    purchases: purchases(scope, from, to),
    achievements: periodAchievements(scope, from, to, timeZone),
    profile: profile(scope, from, to, timeZone, days, totalMinutes),
    coinsEarned: coinsEarned(scope, year),
    award,
  };

  const candidates = yearCandidates(scope, year, { games, finished });
  return { ...recap, candidates, quiz: buildQuiz(recap, seed) };
}

/** O maior pela medida; em empate, o primeiro. null se nenhum passa de zero. */
function best<T>(items: T[], measure: (item: T) => number): T | null {
  let top: T | null = null;
  for (const item of items)
    if (measure(item) > 0 && (!top || measure(item) > measure(top))) top = item;
  return top;
}

// ---------------------------------------------------------------------------
// Jogos

function platforms({ db, userId }: UserScope, from: string, to: string) {
  return db.all<{ platform: string; minutes: number }>(sql`
    select coalesce(s.platform, e.platform_played) as platform, sum(d.minutes) as minutes
    from play_session_days d
    join play_sessions s on s.id = d.session_id
    left join library_entries e on e.user_id = d.user_id and e.game_id = d.game_id
    where d.user_id = ${userId} and d.day between ${from} and ${to}
      and coalesce(s.platform, e.platform_played) is not null
    group by 1
    order by minutes desc, platform
    limit ${TOP_PLATFORMS}
  `);
}

function firstGame({ db, userId }: UserScope, from: string, to: string): YearRecap["firstGame"] {
  return (
    db.all<NonNullable<YearRecap["firstGame"]>>(sql`
      select g.id as gameId, g.igdb_id as igdbId, g.name as name, g.cover_image_id as coverImageId,
        sum(d.minutes) as minutes, min(d.day) as playedOn
      from play_session_days d
      join games g on g.id = d.game_id
      where d.user_id = ${userId} and d.day between ${from} and ${to}
      group by g.id
      order by playedOn, min(d.session_id)
      limit 1
    `)[0] ?? null
  );
}

/** O jogo mais antigo jogado no ano e quantos lançamentos do próprio ano. */
function releases(
  { db }: UserScope,
  games: { gameId: number; minutes: number }[],
  year: number,
): Pick<YearRecap, "oldestGame" | "releasesPlayed"> {
  if (games.length === 0) return { oldestGame: null, releasesPlayed: 0 };
  const minutes = new Map(games.map((g) => [g.gameId, g.minutes]));
  const ids = sql.join(
    games.map((g) => sql`${g.gameId}`),
    sql`, `,
  );
  const rows = db.all<Omit<TopGame, "minutes"> & { releaseYear: number }>(sql`
    select id as gameId, igdb_id as igdbId, name, cover_image_id as coverImageId,
      release_year as releaseYear
    from games
    where id in (${ids}) and release_year is not null
    order by release_year, name
  `);
  const oldest = rows[0];
  return {
    oldestGame: oldest ? { ...oldest, minutes: minutes.get(oldest.gameId) ?? 0 } : null,
    releasesPlayed: rows.filter((r) => r.releaseYear === year).length,
  };
}

// ---------------------------------------------------------------------------
// Zerados, notas, compras, moedas

/** Entre os zerados pela 1ª vez no ano com tempo do IGDB, o de menor razão jogado/história. */
function fastestFinish(
  finished: ReturnType<typeof finishedInPeriod>["finished"],
): YearRecap["fastestFinish"] {
  let top: YearRecap["fastestFinish"] = null;
  for (const { undatedMinutes: _undated, ...game } of finished) {
    if (!game.storyMinutes || game.minutesPlayed <= 0 || game.replays === game.completions)
      continue;
    const ratio = Math.round((game.minutesPlayed / game.storyMinutes) * 100) / 100;
    if (!top || ratio < top.ratio) top = { game, ratio };
  }
  return top;
}

function yearRatings({ db, userId }: UserScope, year: number): YearRecap["ratings"] {
  const prefix = String(year);
  // A avaliação mais recente de cada jogo, entre as feitas no ano.
  const rows = db.all<TopGame & { rating: number }>(sql`
    select g.id as gameId, g.igdb_id as igdbId, g.name as name, g.cover_image_id as coverImageId,
      0 as minutes, r.final as rating
    from ratings r
    join games g on g.id = r.game_id
    where r.user_id = ${userId} and substr(r.created_at, 1, 4) = ${prefix}
      and r.id = (
        select max(r2.id) from ratings r2
        where r2.user_id = r.user_id and r2.game_id = r.game_id
          and substr(r2.created_at, 1, 4) = ${prefix}
      )
    order by r.final desc, g.name
  `);
  if (rows.length === 0) return { count: 0, average: null, best: null, worst: null };
  const average = rows.reduce((sum, r) => sum + r.rating, 0) / rows.length;
  return {
    count: rows.length,
    average: roundScore(average),
    best: { ...rows[0]!, rating: roundScore(rows[0]!.rating) },
    worst: rows.length > 1 ? { ...rows.at(-1)!, rating: roundScore(rows.at(-1)!.rating) } : null,
  };
}

function purchases({ db, userId }: UserScope, from: string, to: string): YearRecap["purchases"] {
  const row = db.all<YearRecap["purchases"]>(sql`
    select count(*) as games,
      coalesce(sum(case when e.via_subscription = 0 then e.price_paid_cents end), 0) as spentCents,
      coalesce(sum(e.price_paid_cents = 0 and e.via_subscription = 0), 0) as free,
      coalesce(sum(e.via_subscription), 0) as viaSubscription,
      coalesce(sum(
        e.prior_minutes = 0 and e.outside_minutes = 0
        and not exists (
          select 1 from play_sessions s where s.user_id = e.user_id and s.game_id = e.game_id
        )
        and not exists (
          select 1 from account_playtimes a
          where a.user_id = e.user_id and a.game_id = e.game_id and a.minutes > 0
        )
      ), 0) as neverPlayed
    from library_entries e
    where e.user_id = ${userId} and e.acquired_on between ${from} and ${to}
  `)[0];
  return row ?? { games: 0, spentCents: 0, free: 0, viaSubscription: 0, neverPlayed: 0 };
}

/** O que entrou de moedas no ano (horas, conquistas, presentes e vendas de temas). */
function coinsEarned({ db, userId }: UserScope, year: number): number {
  return (
    db.all<{ total: number }>(sql`
      select coalesce(sum(amount), 0) as total from coin_ledger
      where user_id = ${userId} and substr(created_at, 1, 4) = ${String(year)}
        and reason in ('playtime', 'achievement', 'grant', 'theme_sale')
    `)[0]?.total ?? 0
  );
}

// ---------------------------------------------------------------------------
// Jogo do ano

interface CandidateSources {
  games: ReturnType<typeof periodGames>;
  finished: ReturnType<typeof finishedInPeriod>["finished"];
}

/**
 * Quem disputa o jogo do ano: os 3 mais jogados entram sempre; depois os zerados no ano (os de
 * maior nota primeiro) e, se sobrar vaga, o 4º e o 5º mais jogados. No máximo 8, em ordem de
 * minutos no ano (a ordem do chaveamento).
 */
export function yearCandidates(
  scope: UserScope,
  year: number,
  sources?: CandidateSources,
): YearCandidate[] {
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const games = sources?.games ?? periodGames(scope, from, to);
  const finished = sources?.finished ?? finishedInPeriod(scope, from, to).finished;
  const ratings = libraryRatings(
    scope,
    [...games, ...finished].map((g) => g.gameId),
  );
  const minutes = new Map(games.map((g) => [g.gameId, g.minutes]));
  const finishedIds = new Set(finished.map((g) => g.gameId));

  const picked = new Map<number, YearCandidate>();
  const add = (game: Omit<TopGame, "minutes">) => {
    if (picked.size >= YEAR_CANDIDATES_MAX || picked.has(game.gameId)) return;
    picked.set(game.gameId, {
      gameId: game.gameId,
      igdbId: game.igdbId,
      name: game.name,
      coverImageId: game.coverImageId,
      minutes: minutes.get(game.gameId) ?? 0,
      finished: finishedIds.has(game.gameId),
      rating: ratings.has(game.gameId) ? roundScore(ratings.get(game.gameId)!) : null,
    });
  };

  const played = games.slice(0, YEAR_CANDIDATES_PLAYED_POOL).map(toRecapGame);
  played.slice(0, YEAR_CANDIDATES_TOP_PLAYED).forEach(add);
  const minutesOf = (game: { gameId: number }) => minutes.get(game.gameId) ?? 0;
  finished
    .toSorted(
      (a, b) =>
        (ratings.get(b.gameId) ?? -1) - (ratings.get(a.gameId) ?? -1) ||
        minutesOf(b) - minutesOf(a) ||
        a.name.localeCompare(b.name),
    )
    .forEach(add);
  played.slice(YEAR_CANDIDATES_TOP_PLAYED).forEach(add);

  return [...picked.values()].toSorted(
    (a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name),
  );
}

function libraryRatings({ db, userId }: UserScope, gameIds: number[]): Map<number, number> {
  if (gameIds.length === 0) return new Map();
  const ids = sql.join(
    [...new Set(gameIds)].map((id) => sql`${id}`),
    sql`, `,
  );
  const rows = db.all<{ gameId: number; rating: number }>(sql`
    select game_id as gameId, rating from library_entries
    where user_id = ${userId} and game_id in (${ids}) and rating is not null
  `);
  return new Map(rows.map((r) => [r.gameId, r.rating]));
}

// ---------------------------------------------------------------------------
// Quiz

type QuizSource = Pick<
  YearRecap,
  "totalMinutes" | "topGames" | "months" | "bestMonth" | "finishedSummary" | "favoriteWeekday"
> & { playedDays: number; gamesPlayed: number };

/** As perguntas com dados suficientes, com as opções sorteadas pela semente. */
export function buildQuiz(recap: QuizSource, seed: number): YearQuizQuestion[] {
  const random = seededRandom(seed);
  const quiz: YearQuizQuestion[] = [];

  const hours = recap.totalMinutes / 60;
  if (hours >= 1) {
    const options = hourRanges(hours, random);
    quiz.push({ id: "hours", options, answer: options.findIndex((r) => hours < r.max) });
  }

  if (recap.topGames.length >= QUIZ_OPTIONS) {
    const [top, ...rest] = recap.topGames;
    const options = shuffle(
      [top!, ...shuffle(rest, random).slice(0, QUIZ_OPTIONS - 1)],
      random,
    ).map(({ sessions: _sessions, ...game }) => game);
    quiz.push({
      id: "topGame",
      options,
      answer: options.findIndex((g) => g.gameId === top!.gameId),
    });
  }

  const playedMonths = recap.months.filter((m) => m.minutes > 0).length;
  if (recap.bestMonth && playedMonths >= 2) {
    const others = shuffle(
      recap.months.map((m) => m.month).filter((m) => m !== recap.bestMonth!.month),
      random,
    ).slice(0, QUIZ_OPTIONS - 1);
    const options = [recap.bestMonth.month, ...others].toSorted((a, b) => a - b);
    quiz.push({ id: "month", options, answer: options.indexOf(recap.bestMonth.month) });
  }

  const count = recap.finishedSummary.games;
  if (count >= 1) {
    const near = [];
    for (let n = Math.max(0, count - 3); n <= count + 4; n++) if (n !== count) near.push(n);
    const options = [count, ...shuffle(near, random).slice(0, QUIZ_OPTIONS - 1)].toSorted(
      (a, b) => a - b,
    );
    quiz.push({ id: "finished", options, answer: options.indexOf(count) });
  }

  if (recap.favoriteWeekday && recap.playedDays >= WEEKDAY_MIN_PLAYED_DAYS) {
    const day = recap.favoriteWeekday.weekday;
    const others = shuffle(
      [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== day),
      random,
    ).slice(0, QUIZ_OPTIONS - 1);
    const options = [day, ...others].toSorted((a, b) => a - b);
    quiz.push({ id: "weekday", options, answer: options.indexOf(day) });
  }

  return quiz;
}

/**
 * 4 faixas seguidas de horas, do mesmo tamanho (um número redondo perto de um terço do total), com
 * a certa numa posição sorteada (sem faixas negativas).
 */
function hourRanges(hours: number, random: () => number): HoursRange[] {
  const step = niceStep(hours / 3);
  const bucket = Math.floor(hours / step);
  const position = Math.min(Math.floor(random() * QUIZ_OPTIONS), bucket);
  const first = bucket - position;
  return Array.from({ length: QUIZ_OPTIONS }, (_, i) => ({
    min: (first + i) * step,
    max: (first + i + 1) * step,
  }));
}

/** O menor número "redondo" (1, 2, 5, 10, 20, 50…) que não é menor que `value`. */
function niceStep(value: number): number {
  let magnitude = 1;
  for (;;) {
    for (const base of [1, 2, 5]) if (base * magnitude >= value) return base * magnitude;
    magnitude *= 10;
  }
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
