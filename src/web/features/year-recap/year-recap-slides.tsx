import { formatScore } from "@shared/ratings";
import { StarIcon } from "@/components/icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { YearRecap } from "@shared/year-recap";
import {
  criticJoke,
  gamesJoke,
  genresJokes,
  hoursJoke,
  hoursLabel,
  introLine,
  monthName,
  quizVerdict,
  rhythmJokes,
  shoppingJoke,
  trophiesJoke,
  weekdayName,
  yearComparison,
  yearRecapText,
  type YearSlide,
} from "@shared/year-recap-text";
import { profileTitle } from "@shared/recap-text";
import { formatBrl } from "@shared/money";
import { GameCover } from "@/components/game-cover";
import { genreName } from "@/lib/igdb-labels";
import { formatMinutes } from "@/lib/format";
import { currentLocale, intlLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Bar, BigTime, Kicker, MiniStat, SummaryStat } from "@/features/recap/recap-slides";

// Os slides de conteúdo da retrospectiva do ano (o quiz e o mata-mata ficam nos arquivos deles).
// Como no recap, a cor de fundo vem de `yearSlideTheme` e todo o resto usa `currentColor`.

const themes: Record<Exclude<YearSlide, `quiz-${string}`>, string> = {
  intro: "bg-status-playing text-status-playing-foreground",
  hours: "bg-card text-card-foreground",
  rhythm: "bg-foreground text-background",
  games: "bg-status-backlog text-status-backlog-foreground",
  genres: "bg-status-wishlist text-status-wishlist-foreground",
  discoveries: "bg-status-finished text-status-finished-foreground",
  trophies: "bg-status-paused text-status-paused-foreground",
  critic: "bg-card text-card-foreground",
  shopping: "bg-status-wishlist text-status-wishlist-foreground",
  bracket: "bg-status-playing text-status-playing-foreground",
  summary: "bg-card text-card-foreground",
  empty: "bg-card text-card-foreground",
};

/** As perguntas do quiz usam o fundo de "pergunta" (o contrário do texto). */
export function yearSlideTheme(id: YearSlide): string {
  return id.startsWith("quiz-")
    ? "bg-primary text-primary-foreground"
    : themes[id as keyof typeof themes];
}

const useShared = () => yearRecapText(currentLocale());

/** Uma linha de humor: menor e com o marcador do pixel. */
function Joke({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex gap-2 text-lg leading-tight", className)}>
      <span aria-hidden className="font-pixel text-[10px] leading-[22px]">
        ▶
      </span>
      <span>{children}</span>
    </p>
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------------------

export function IntroSlide({ recap }: { recap: YearRecap }) {
  const { t } = useTranslation("yearRecap");
  const s = useShared();
  return (
    <>
      <Kicker>{s("kicker")}</Kicker>
      <p className="mt-auto font-pixel text-[56px] leading-none">{recap.year}</p>
      <p className="mt-6 text-2xl leading-tight">{introLine(recap, currentLocale())}</p>
      <p className="mt-auto pt-4 text-lg leading-tight opacity-80">{t("intro.cta")}</p>
      {recap.inProgress && (
        <p className="mt-2 text-sm opacity-80">{s("partial", { year: recap.year })}</p>
      )}
    </>
  );
}

export function HoursSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const locale = currentLocale();
  return (
    <>
      <Kicker>{s("hours.title")}</Kicker>
      <div className="my-auto space-y-5 py-4">
        <BigTime minutes={recap.totalMinutes} />
        <p className="text-lg leading-tight">{yearComparison(recap, locale)}</p>
        <Joke>{hoursJoke(recap, locale)}</Joke>
      </div>
      <dl className="grid grid-cols-2 gap-3 border-t-2 border-current/30 pt-4">
        <MiniStat label={s("summary.games")} value={recap.gamesPlayed} />
        <MiniStat label={s("summary.sessions")} value={recap.sessions} />
      </dl>
      <p className="mt-3 text-sm opacity-80">
        {s("hours.days", { played: recap.playedDays, total: recap.daysInYear })} ·{" "}
        {s("hours.run", { count: recap.longestRun })}
      </p>
    </>
  );
}

export function RhythmSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const locale = currentLocale();
  const max = Math.max(...recap.months.map((m) => m.minutes), 1);
  const title = profileTitle(recap.profile, locale);
  return (
    <>
      <Kicker>{s("rhythm.title")}</Kicker>
      {title && <p className="mt-2 display-md">{title}</p>}

      <div className="mt-6" aria-hidden>
        <div className="flex h-24 items-end gap-1">
          {recap.months.map((m) => (
            <div
              key={m.month}
              className={cn("flex-1", m.minutes > 0 ? "bg-current" : "bg-current/25")}
              style={{ height: m.minutes > 0 ? `${(m.minutes / max) * 100}%` : "3px" }}
            />
          ))}
        </div>
        <div className="mt-1.5 flex gap-1 font-pixel text-[8px] opacity-80">
          {recap.months.map((m) => (
            <span key={m.month} className="flex-1 text-center">
              {monthName(m.month, locale).charAt(0).toLocaleUpperCase()}
            </span>
          ))}
        </div>
      </div>

      <ul className="mt-6 space-y-2 text-lg leading-tight">
        {recap.bestMonth && (
          <li>
            {s("rhythm.bestMonth", { month: capitalize(monthName(recap.bestMonth.month, locale)) })}
          </li>
        )}
        {recap.favoriteWeekday && (
          <li>
            {s("rhythm.weekday", { weekday: weekdayName(recap.favoriteWeekday.weekday, locale) })}
          </li>
        )}
        {recap.longestSession && (
          <li>
            {s("rhythm.longest", {
              duration: formatMinutes(recap.longestSession.minutes),
              game: recap.longestSession.name,
            })}
          </li>
        )}
      </ul>
      <div className="mt-auto space-y-2 pt-4">
        {rhythmJokes(recap, locale).map((joke) => (
          <Joke key={joke}>{joke}</Joke>
        ))}
      </div>
    </>
  );
}

export function GamesSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const locale = currentLocale();
  const [first, ...rest] = recap.topGames.slice(0, 5);
  if (!first) return null;
  const joke = gamesJoke(recap, locale);
  return (
    <>
      <Kicker>{s("games.title")}</Kicker>
      <div className="mt-4 flex gap-4">
        <GameCover
          name={first.name}
          imageId={first.coverImageId}
          size="cover_big"
          className="w-24 shrink-0"
        />
        <div className="min-w-0">
          <p className="display-xs opacity-80">#1</p>
          <p className="mt-1 line-clamp-3 text-2xl leading-tight">{first.name}</p>
          <p className="mt-2 display-sm">{formatMinutes(first.minutes)}</p>
        </div>
      </div>
      {rest.length > 0 && (
        <ol className="mt-5 space-y-2.5">
          {rest.map((game, i) => (
            <li key={game.gameId} className="flex items-center gap-3">
              <span className="w-5 shrink-0 font-pixel text-[12px]">{i + 2}</span>
              <GameCover
                name={game.name}
                imageId={game.coverImageId}
                size="thumb"
                className="w-8 shrink-0"
              />
              <p className="min-w-0 flex-1 truncate text-lg leading-tight">{game.name}</p>
              <span className="shrink-0 text-sm tabular-nums opacity-80">
                {formatMinutes(game.minutes)}
              </span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-auto space-y-2 pt-4">
        {joke && <Joke>{joke}</Joke>}
        <p className="text-sm opacity-80">
          {s("games.count", { count: recap.gamesPlayed })}
          {recap.firstGame && ` · ${s("games.first", { game: recap.firstGame.name })}`}
        </p>
      </div>
    </>
  );
}

export function GenresSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const [first] = recap.topGenres;
  if (!first) return null;
  return (
    <>
      <Kicker>{s("genres.title")}</Kicker>
      <p className="mt-3 font-pixel text-[22px] leading-tight break-words">
        {genreName(first.genre)}
      </p>
      <ol className="mt-5 space-y-3">
        {recap.topGenres.map((genre) => (
          <li key={genre.genre} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-lg">
              <span className="min-w-0 truncate">{genreName(genre.genre)}</span>
              <span className="shrink-0 tabular-nums opacity-80">
                {formatMinutes(genre.minutes)}
              </span>
            </div>
            <Bar ratio={genre.minutes / first.minutes} />
          </li>
        ))}
      </ol>
      {recap.platforms.length > 0 && (
        <p className="mt-5 text-lg leading-tight">
          {recap.platforms
            .map((p) => `${p.platform} · ${hoursLabel(p.minutes, currentLocale())}`)
            .join("   ")}
        </p>
      )}
      <div className="mt-auto space-y-2 pt-4">
        {genresJokes(recap, currentLocale()).map((joke) => (
          <Joke key={joke}>{joke}</Joke>
        ))}
      </div>
    </>
  );
}

export function DiscoveriesSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const fresh = recap.newGames.slice(0, 3);
  const [back] = recap.returningGames;
  return (
    <>
      <Kicker>{s("discoveries.title")}</Kicker>
      <div className="my-auto space-y-6 py-4">
        {fresh.length > 0 && (
          <section>
            <p className="display-sm">{s("discoveries.new", { count: recap.newGames.length })}</p>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {fresh.map((game) => (
                <li key={game.gameId} className="min-w-0">
                  <GameCover name={game.name} imageId={game.coverImageId} size="cover_big" />
                  <p className="mt-2 line-clamp-2 text-sm leading-tight">{game.name}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {back && (
          <section className="space-y-2">
            <p className="text-lg leading-tight">
              {s("discoveries.back", { game: back.name, days: back.daysAway })}
            </p>
            <Joke>{s("joke.comeback")}</Joke>
          </section>
        )}
      </div>
    </>
  );
}

export function TrophiesSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const locale = currentLocale();
  const { finished, finishedSummary, achievements } = recap;
  const joke = trophiesJoke(recap, locale);
  const rarity = achievements.rarest
    ? `${new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 1 }).format(achievements.rarest.rarity)}%`
    : null;
  return (
    <>
      <Kicker>{s("trophies.title")}</Kicker>
      <div className="my-auto space-y-5 py-4">
        {finished.length > 0 && (
          <section>
            <p className="display-md">{s("trophies.finished", { count: finishedSummary.games })}</p>
            {finishedSummary.full > 0 && (
              <p className="text-lg opacity-80">
                {s("trophies.full", { count: finishedSummary.full })}
              </p>
            )}
            <ul className="mt-3 grid grid-cols-4 gap-2">
              {finished.slice(0, 8).map((game) => (
                <li key={game.gameId}>
                  <GameCover name={game.name} imageId={game.coverImageId} size="cover_big" />
                </li>
              ))}
            </ul>
          </section>
        )}
        {achievements.unlocked > 0 && (
          <section>
            <p className="display-sm">
              {s("trophies.achievements", { count: achievements.unlocked })}
            </p>
            {achievements.rarest && rarity && (
              <p className="mt-1 text-lg leading-tight opacity-80">
                {s("trophies.rarest", { title: achievements.rarest.title, rarity })}
              </p>
            )}
          </section>
        )}
      </div>
      {joke && <Joke className="pt-2">{joke}</Joke>}
    </>
  );
}

export function CriticSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const { ratings } = recap;
  const locale = currentLocale();
  const joke = criticJoke(recap, locale);
  return (
    <>
      <Kicker>{s("critic.title")}</Kicker>
      <div className="my-auto space-y-5 py-4">
        <p className="font-pixel text-[40px] leading-none">
          {ratings.average === null ? "—" : formatScore(ratings.average, locale)}
        </p>
        <p className="text-lg">
          {s("critic.average", {
            average: ratings.average === null ? "—" : formatScore(ratings.average, locale),
          })}{" "}
          · {s("critic.count", { count: ratings.count })}
        </p>
        {ratings.best && (
          <div className="flex items-center gap-3">
            <GameCover
              name={ratings.best.name}
              imageId={ratings.best.coverImageId}
              size="thumb"
              className="w-10 shrink-0"
            />
            <p className="text-lg leading-tight">
              {s("critic.best", {
                game: ratings.best.name,
                rating: formatScore(ratings.best.rating, locale),
              })}
            </p>
          </div>
        )}
        {ratings.worst && (
          <p className="text-lg leading-tight opacity-80">
            {s("critic.worst", {
              game: ratings.worst.name,
              rating: formatScore(ratings.worst.rating, locale),
            })}
          </p>
        )}
      </div>
      {joke && <Joke>{joke}</Joke>}
    </>
  );
}

export function ShoppingSlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  const locale = currentLocale();
  const { purchases } = recap;
  return (
    <>
      <Kicker>{s("shopping.title")}</Kicker>
      <div className="my-auto space-y-3 py-4 text-lg leading-tight">
        <p className="display-md">{s("shopping.bought", { count: purchases.games })}</p>
        {purchases.spentCents > 0 && (
          <p>{s("shopping.spent", { amount: formatBrl(purchases.spentCents, locale) })}</p>
        )}
        {purchases.free > 0 && <p>{s("shopping.free", { count: purchases.free })}</p>}
        {purchases.neverPlayed > 0 && (
          <p>{s("shopping.neverPlayed", { count: purchases.neverPlayed })}</p>
        )}
      </div>
      <Joke>{shoppingJoke(recap, locale)}</Joke>
    </>
  );
}

export function SummarySlide({
  recap,
  score,
}: {
  recap: YearRecap;
  score: { right: number; total: number };
}) {
  const s = useShared();
  const locale = currentLocale();
  const [topGenre] = recap.topGenres;
  const award = recap.award;
  return (
    <>
      <Kicker>{s("summary.title", { year: recap.year })}</Kicker>
      {award ? (
        <div className="mt-4 flex items-center gap-4">
          <GameCover
            name={award.name}
            imageId={award.coverImageId}
            size="cover_big"
            className="w-20 shrink-0"
          />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 display-xs opacity-80">
              <StarIcon aria-hidden className="size-3" />
              {s("award.title")}
            </p>
            <p className="mt-1 line-clamp-2 text-xl leading-tight">{award.name}</p>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-lg opacity-80">{s("award.none")}</p>
      )}
      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4">
        <SummaryStat label={s("summary.hours")} value={hoursLabel(recap.totalMinutes, locale)} />
        <SummaryStat label={s("summary.games")} value={recap.gamesPlayed} />
        <SummaryStat label={s("summary.finished")} value={recap.finishedSummary.games} />
        <SummaryStat label={s("summary.achievements")} value={recap.achievements.unlocked} />
        <SummaryStat
          label={s("summary.genre")}
          value={topGenre ? genreName(topGenre.genre) : "—"}
        />
        <SummaryStat label={s("summary.coins")} value={recap.coinsEarned} />
      </dl>
      {score.total > 0 && (
        <div className="mt-5 border-t-2 border-current/30 pt-3">
          <p className="text-lg">{s("summary.quiz", { score: score.right, total: score.total })}</p>
          <p className="text-sm opacity-80">{quizVerdict(score.right, score.total, locale)}</p>
        </div>
      )}
      <p className="mt-auto pt-4 font-pixel text-[12px]">
        Zer<span className="text-primary">ô</span>metro
      </p>
    </>
  );
}

export function EmptySlide({ recap }: { recap: YearRecap }) {
  const s = useShared();
  return (
    <>
      <Kicker>{s("title", { year: recap.year })}</Kicker>
      <p className="mt-auto display-md">{s("empty.title")}</p>
      <p className="mt-4 mb-auto text-xl leading-tight opacity-80">
        {s("empty.body", { year: recap.year })}
      </p>
    </>
  );
}
