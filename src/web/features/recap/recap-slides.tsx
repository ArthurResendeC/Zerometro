import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { genreName } from "@/lib/igdb-labels";
import type { Recap } from "@shared/recap";
import type { RecapSlideId } from "@shared/recap-slides";
import {
  comparison,
  dayLabel,
  periodLabel,
  profileFacts,
  profileTitle,
  recapKicker,
} from "@shared/recap-text";
import { GameCover } from "@/components/game-cover";
import { completionTypeName } from "@/lib/labels";
import { currentLocale, intlLocale } from "@/lib/i18n";
import { formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";

// Os slides do recap. Cada um ocupa a moldura 9:16 inteira; a cor de fundo vem de `slideThemes`
// e todo o resto usa `currentColor`, então funciona nos temas claro e escuro.

export const slideThemes: Record<RecapSlideId, string> = {
  intro: "bg-status-playing text-status-playing-foreground",
  games: "bg-status-backlog text-status-backlog-foreground",
  genres: "bg-status-wishlist text-status-wishlist-foreground",
  discoveries: "bg-status-finished text-status-finished-foreground",
  moments: "bg-card text-card-foreground",
  profile: "bg-foreground text-background",
  trophies: "bg-status-paused text-status-paused-foreground",
  summary: "bg-card text-card-foreground",
  empty: "bg-card text-card-foreground",
};

export function RecapSlide({ id, recap }: { id: RecapSlideId; recap: Recap }) {
  switch (id) {
    case "intro":
      return <IntroSlide recap={recap} />;
    case "games":
      return <GamesSlide recap={recap} />;
    case "genres":
      return <GenresSlide recap={recap} />;
    case "discoveries":
      return <DiscoveriesSlide recap={recap} />;
    case "moments":
      return <MomentsSlide recap={recap} />;
    case "profile":
      return <ProfileSlide recap={recap} />;
    case "trophies":
      return <TrophiesSlide recap={recap} />;
    case "summary":
      return <SummarySlide recap={recap} />;
    case "empty":
      return <EmptySlide recap={recap} />;
  }
}

// ---------------------------------------------------------------------------
// Peças

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="display-xs opacity-80">{children}</p>;
}

function Title({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("mt-2 display-md", className)}>{children}</h2>;
}

/** "12h 40min" com as horas grandes e os minutos menores (cabe na largura do celular). */
export function BigTime({ minutes, className }: { minutes: number; className?: string }) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return (
    <p className={cn("font-pixel leading-none", className)}>
      {h > 0 && <span className="text-[40px]">{h}h</span>}
      {(m > 0 || h === 0) && (
        <span className={h > 0 ? "ml-2 text-[20px]" : "text-[40px]"}>{m}min</span>
      )}
    </p>
  );
}

/** Uma barra horizontal na cor do texto. */
export function Bar({ ratio }: { ratio: number }) {
  return (
    <div className="h-2 bg-current/20" aria-hidden>
      <div className="h-full bg-current" style={{ width: `${Math.max(ratio, 0.02) * 100}%` }} />
    </div>
  );
}

function Fact({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div>
      <p className="display-xs opacity-80">{label}</p>
      <p className="mt-1.5 display-md">{value}</p>
      {hint && <p className="mt-1 text-sm leading-tight opacity-80">{hint}</p>}
    </div>
  );
}

/** Quanto do período o recap cobre: o título do período e o "parcial" enquanto não acabou. */
function usePeriodWords(recap: Recap) {
  const { t } = useTranslation("recap");
  return {
    /** "da semana" / "do mês". */
    of: t(`ofPeriod.${recap.period}`),
    /** "nesta semana" / "neste mês". */
    in: t(`inPeriod.${recap.period}`),
    partial: t(`partial.${recap.period}`),
  };
}

// ---------------------------------------------------------------------------
// Slides

/** As letras do eixo de dias (segunda a domingo). */
const WEEKDAY_KEYS = [
  "weekday.1",
  "weekday.2",
  "weekday.3",
  "weekday.4",
  "weekday.5",
  "weekday.6",
  "weekday.7",
] as const;

function IntroSlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const locale = currentLocale();
  const { trend, text } = comparison(
    recap.period,
    recap.totalMinutes,
    recap.previousMinutes,
    locale,
  );
  const arrow = trend === "up" ? "▲" : trend === "down" ? "▼" : "=";
  const max = Math.max(...recap.daily.map((d) => d.minutes), 1);
  const isWeek = recap.period === "week";
  const words = usePeriodWords(recap);

  return (
    <>
      <Kicker>{recapKicker(recap.period, recap.from, locale)}</Kicker>
      <p className="mt-1 text-lg opacity-80">
        {periodLabel(recap.period, recap.from, recap.to, locale)}
      </p>

      <div className="mt-auto">
        <p className="display-xs opacity-80">{t("intro.balance")}</p>
        <BigTime minutes={recap.totalMinutes} className="mt-3" />
        <p className="mt-3 text-lg leading-tight">
          <span aria-hidden className="mr-1.5 font-pixel text-[12px]">
            {arrow}
          </span>
          {text}
        </p>
      </div>

      <div className="mt-6" aria-hidden>
        <div className={cn("flex h-24 items-end", isWeek ? "gap-2" : "gap-px")}>
          {recap.daily.map((day) => (
            <div
              key={day.date}
              className={cn(
                "flex-1",
                day.date > recap.today ? "bg-current/10" : "bg-current",
                day.minutes === 0 && day.date <= recap.today && "bg-current/25",
              )}
              style={{ height: day.minutes > 0 ? `${(day.minutes / max) * 100}%` : "3px" }}
            />
          ))}
        </div>
        <div
          className={cn(
            "mt-1.5 flex font-pixel text-[8px] opacity-80",
            isWeek ? "gap-2" : "justify-between",
          )}
        >
          {isWeek
            ? recap.daily.map((day, i) => (
                <span key={day.date} className="flex-1 text-center">
                  {t(WEEKDAY_KEYS[i] ?? "weekday.1")}
                </span>
              ))
            : [recap.from, recap.to].map((d) => <span key={d}>{Number(d.slice(8))}</span>)}
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-3 border-t-2 border-current/30 pt-4">
        <MiniStat label={t("intro.days")} value={`${recap.playedDays}/${recap.daily.length}`} />
        <MiniStat label={t("intro.sessions")} value={recap.sessions} />
        <MiniStat label={t("intro.games")} value={recap.gamesPlayed} />
      </dl>
      {recap.inProgress && <p className="mt-3 text-sm opacity-80">{words.partial}</p>}
    </>
  );
}

export function MiniStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="display-xs opacity-80">{label}</dt>
      <dd className="mt-1.5 display-sm">{value}</dd>
    </div>
  );
}

function GamesSlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const words = usePeriodWords(recap);
  // Até o 4º lugar, uma linha por jogo: com 5 jogos e o título, o slide passava da moldura.
  const [first, ...rest] = recap.topGames.slice(0, 4);
  if (!first) return null;
  return (
    <>
      <Kicker>{t("games.kicker")}</Kicker>
      <Title>{t("games.title", { period: words.of })}</Title>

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
          <p className="text-sm opacity-80">{t("games.sessions", { count: first.sessions })}</p>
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

      <p className="mt-auto pt-4 text-sm opacity-80">
        {t("games.differentGames", { count: recap.gamesPlayed, period: words.in })}
      </p>
    </>
  );
}

function GenresSlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const [first] = recap.topGenres;
  if (!first) return null;
  const max = first.minutes;
  return (
    <>
      <Kicker>{t("genres.kicker")}</Kicker>
      <Title>{t("genres.title")}</Title>
      <p className="mt-3 font-pixel text-[22px] leading-tight break-words">
        {genreName(first.genre)}
      </p>

      <ol className="mt-8 space-y-4">
        {recap.topGenres.map((genre, i) => (
          <li key={genre.genre} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-lg">
              <span className="min-w-0 truncate">
                <span className="mr-2 font-pixel text-[10px]">{i + 1}</span>
                {genreName(genre.genre)}
              </span>
              <span className="shrink-0 tabular-nums opacity-80">
                {formatMinutes(genre.minutes)}
              </span>
            </div>
            <Bar ratio={genre.minutes / max} />
          </li>
        ))}
      </ol>

      <p className="mt-auto pt-4 text-sm opacity-80">{t("genres.note")}</p>
    </>
  );
}

function DiscoveriesSlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const fresh = recap.newGames.slice(0, 3);
  const back = recap.returningGames.slice(0, 3);
  return (
    <>
      <Kicker>{t("discoveries.kicker")}</Kicker>
      <Title>{fresh.length > 0 ? t("discoveries.fresh") : t("discoveries.back")}</Title>

      {/* Pouco conteúdo: o corpo fica no meio do espaço que sobra. */}
      <div className="my-auto space-y-6 py-4">
        {fresh.length > 0 && (
          <section>
            <p className="display-xs opacity-80">{t("discoveries.firstTime")}</p>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {fresh.map((game) => (
                <li key={game.gameId} className="min-w-0">
                  <GameCover name={game.name} imageId={game.coverImageId} size="cover_big" />
                  <p className="mt-2 line-clamp-2 text-sm leading-tight">{game.name}</p>
                  <p className="text-sm opacity-80">{formatMinutes(game.minutes)}</p>
                </li>
              ))}
            </ul>
            {recap.newGames.length > fresh.length && (
              <p className="mt-2 text-sm opacity-80">
                {t("discoveries.more", { count: recap.newGames.length - fresh.length })}
              </p>
            )}
          </section>
        )}

        {back.length > 0 && (
          <section>
            <p className="display-xs opacity-80">{t("discoveries.comeBack")}</p>
            <ul className="mt-3 space-y-3">
              {back.map((game) => (
                <li key={game.gameId} className="flex items-center gap-3">
                  <GameCover
                    name={game.name}
                    imageId={game.coverImageId}
                    size="thumb"
                    className="w-9 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-lg leading-tight">{game.name}</p>
                    <p className="text-sm opacity-80">
                      {t("discoveries.daysAway", { count: game.daysAway })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function MomentsSlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const locale = currentLocale();
  const { bestDay, longestSession, longestRun } = recap;
  return (
    <>
      <Kicker>{t("moments.kicker")}</Kicker>
      <Title>{t("moments.title")}</Title>
      <div className="my-auto space-y-7 py-4">
        {bestDay && (
          <Fact
            label={t("moments.bestDay")}
            value={formatMinutes(bestDay.minutes)}
            hint={dayLabel(bestDay.date, locale)}
          />
        )}
        {longestSession && (
          <Fact
            label={t("moments.longest")}
            value={formatMinutes(longestSession.minutes)}
            hint={longestSession.name}
          />
        )}
        {longestRun >= 2 && (
          <Fact
            label={t("moments.streak")}
            value={t("moments.streakValue", { count: longestRun })}
            hint={t("moments.streakHint")}
          />
        )}
      </div>
    </>
  );
}

function ProfileSlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const locale = currentLocale();
  return (
    <>
      <Kicker>{t("profile.kicker")}</Kicker>
      <p className="mt-auto display-lg break-words">{profileTitle(recap.profile, locale)}</p>
      <ul className="mt-6 space-y-2 text-xl leading-tight">
        {profileFacts(recap.profile, locale).map((fact) => (
          <li key={fact} className="flex gap-2">
            <span aria-hidden className="font-pixel text-[10px] leading-[24px]">
              ▶
            </span>
            {fact}
          </li>
        ))}
      </ul>
      <p className="mt-auto pt-4 text-sm opacity-80">{t("profile.note")}</p>
    </>
  );
}

/** Abaixo disso, a conquista é rara de verdade: "só 4,2% dos jogadores". */
const RARE_PERCENT = 20;

function TrophiesSlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const { finished, achievements } = recap;
  const shown = finished.slice(0, 3);
  const rarity = achievements.rarest?.rarity ?? 0;
  const rarityValue = new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 1 }).format(
    rarity,
  );
  const playersValue = t("trophies.playersValue", { value: rarityValue });
  return (
    <>
      <Kicker>{t("trophies.kicker")}</Kicker>
      <Title>{finished.length > 0 ? t("trophies.done") : t("trophies.achievements")}</Title>

      <div className="my-auto space-y-6 py-4">
        {shown.length > 0 && (
          <section>
            <p className="display-xs opacity-80">
              {t("trophies.finished", { count: finished.length })}
            </p>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {shown.map((game) => (
                <li key={game.gameId} className="min-w-0">
                  <GameCover name={game.name} imageId={game.coverImageId} size="cover_big" />
                  <p className="mt-2 line-clamp-2 text-sm leading-tight">{game.name}</p>
                  <p className="text-sm opacity-80">{completionTypeName(game.type)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {achievements.unlocked > 0 && (
          <section>
            <p className="display-xs opacity-80">
              {t("trophies.unlocked", { count: achievements.unlocked })}{" "}
              {t("trophies.inGames", { count: achievements.games })}
            </p>
            {achievements.rarest && (
              <div className="mt-3 flex items-center gap-3 bg-current/10 p-3">
                {achievements.rarest.iconUrl && (
                  <img
                    src={achievements.rarest.iconUrl}
                    alt=""
                    className="size-14 shrink-0 frame-ring [image-rendering:pixelated]"
                  />
                )}
                <div className="min-w-0">
                  <p className="display-xs opacity-80">{t("trophies.rarest")}</p>
                  <p className="mt-1 line-clamp-2 text-lg leading-tight">
                    {achievements.rarest.title}
                  </p>
                  <p className="text-sm leading-tight opacity-80">
                    {achievements.rarest.gameName} ·{" "}
                    {rarity < RARE_PERCENT
                      ? t("trophies.rare", { value: playersValue })
                      : t("trophies.common", { value: playersValue })}
                  </p>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}

function SummarySlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const locale = currentLocale();
  const [topGame] = recap.topGames;
  const [topGenre] = recap.topGenres;
  return (
    <>
      <Kicker>{recapKicker(recap.period, recap.from, locale)}</Kicker>
      <p className="mt-1 text-lg opacity-80">
        {periodLabel(recap.period, recap.from, recap.to, locale)}
      </p>

      {topGame && (
        <div className="mt-5 flex items-center gap-4">
          <GameCover
            name={topGame.name}
            imageId={topGame.coverImageId}
            size="cover_big"
            className="w-20 shrink-0"
          />
          <div className="min-w-0">
            <p className="display-xs opacity-80">{t("summary.topGame")}</p>
            <p className="mt-1 line-clamp-2 text-xl leading-tight">{topGame.name}</p>
          </div>
        </div>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
        <SummaryStat label={t("summary.time")} value={formatMinutes(recap.totalMinutes)} />
        <SummaryStat
          label={t("summary.daysPlayed")}
          value={`${recap.playedDays}/${recap.daily.length}`}
        />
        <SummaryStat
          label={t("summary.topGenre")}
          value={topGenre ? genreName(topGenre.genre) : "—"}
        />
        <SummaryStat label={t("summary.games")} value={recap.gamesPlayed} />
        <SummaryStat label={t("summary.finished")} value={recap.finished.length} />
        <SummaryStat label={t("summary.achievements")} value={recap.achievements.unlocked} />
      </dl>

      <p className="mt-auto pt-4 font-pixel text-[12px]">
        Zer<span className="text-primary">ô</span>metro
      </p>
    </>
  );
}

export function SummaryStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="display-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate text-xl leading-tight">{value}</dd>
    </div>
  );
}

function EmptySlide({ recap }: { recap: Recap }) {
  const { t } = useTranslation("recap");
  const locale = currentLocale();
  const isWeek = recap.period === "week";
  return (
    <>
      <Kicker>{recapKicker(recap.period, recap.from, locale)}</Kicker>
      <p className="mt-1 text-lg opacity-80">
        {periodLabel(recap.period, recap.from, recap.to, locale)}
      </p>
      <p className="mt-auto display-md">{isWeek ? t("empty.week") : t("empty.month")}</p>
      <p className="mt-4 mb-auto text-xl leading-tight opacity-80">
        {recap.inProgress
          ? t("empty.stillTime", { period: t(isWeek ? "empty.periodWeek" : "empty.periodMonth") })
          : t("empty.rest")}
      </p>
    </>
  );
}
