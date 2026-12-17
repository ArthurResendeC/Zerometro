import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Stats, StreakStats } from "@shared/stats";
import { GameCard, GameGrid } from "@/components/game-card";
import { GameCover } from "@/components/game-cover";
import { PixelFlame } from "@/components/icons";
import { TimerButton } from "@/components/timer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DiscoverSection } from "@/features/feeds/discover-section";
import { ForecastCard } from "@/features/forecast/forecast-card";
import { ActivityHeatmap } from "@/features/stats/activity-heatmap";
import { DayGamesDialog } from "@/features/stats/day-games-dialog";
import { WeeksChart } from "@/features/stats/weeks-chart";
import { YearRecapBanner } from "@/features/year-recap/year-recap-banner";
import { formatMinutes } from "@/lib/format";
import { libraryListQuery } from "@/features/library/queries";
import { heatmapQuery, statsQuery } from "@/features/stats/queries";
import { cn } from "@/lib/utils";

const playingQuery = libraryListQuery({ status: "playing" });

export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(playingQuery),
      context.queryClient.ensureQueryData(statsQuery()),
      context.queryClient.ensureQueryData(heatmapQuery()),
    ]),
  component: Dashboard,
});

function Dashboard() {
  const { t } = useTranslation("home");
  const { data: playing } = useSuspenseQuery(playingQuery);
  const { data: stats } = useSuspenseQuery(statsQuery());
  const { data: heatmap } = useSuspenseQuery(heatmapQuery());
  const [openDay, setOpenDay] = useState<string | null>(null);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h1 className="display-lg">{t("title")}</h1>
          <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
        </div>
        <YearRecapBanner />
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
          <StreakCard streak={stats.streak} />
          <StatCard
            label={t("stat.today")}
            value={formatMinutes(stats.todayMinutes)}
            hint={t("stat.thisWeek", { time: formatMinutes(stats.thisWeekMinutes) })}
          />
          <StatCard
            label={t("stat.dailyAverage")}
            value={formatMinutes(stats.last30Days.perDay)}
            hint={
              stats.last30Days.playedDays > 0
                ? t("stat.perPlayedDay", { time: formatMinutes(stats.last30Days.perPlayedDay) })
                : t("stat.last30Days")
            }
          />
          <StatCard
            label={t("stat.weeklyAverage")}
            value={formatMinutes(stats.weeklyAverageMinutes)}
            hint={t("stat.total", { time: formatMinutes(stats.totalMinutes) })}
          />
        </div>
        {/* O m-1 do Card anularia a margem do space-y: a div leva a margem. */}
        <div>
          <ForecastCard />
        </div>
        <WeeksChart weeks={stats.weeks} />
        <ActivityHeatmap heatmap={heatmap} onDayClick={setOpenDay} />
        <DayGamesDialog date={openDay} onClose={() => setOpenDay(null)} />
      </section>

      <section className="space-y-4">
        <h2 className="display-md">{t("playing.title")}</h2>
        {playing.items.length === 0 ? (
          <Card className="items-start gap-3 p-6">
            <p className="text-muted-foreground">{t("playing.empty")}</p>
            <div className="flex flex-wrap">
              <Button asChild>
                <Link to="/add">{t("playing.add")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/library" search={{ status: "backlog" }}>
                  {t("playing.upNext")}
                </Link>
              </Button>
            </div>
          </Card>
        ) : (
          <GameGrid>
            {playing.items.map((item) => (
              <div key={item.gameId} className="flex flex-col gap-2">
                <GameCard item={item} />
                <TimerButton
                  gameId={item.gameId}
                  size="sm"
                  variant="outline"
                  compact
                  className="mt-auto"
                />
              </div>
            ))}
          </GameGrid>
        )}
      </section>

      {stats.topGames.length > 0 && <TopGames games={stats.topGames} />}

      <DiscoverSection />
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint: ReactNode }) {
  return (
    <Card className="gap-2">
      <p className="display-xs text-muted-foreground">{label}</p>
      <p className="display-md tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Card>
  );
}

function StreakCard({ streak }: { streak: StreakStats }) {
  const { t } = useTranslation("home");
  const lit = streak.current > 0;
  const time = formatMinutes(streak.todayRemainingMinutes);
  const status = streak.todayCounts
    ? t("streak.today")
    : streak.atRisk
      ? t("streak.atRisk", { time })
      : t("streak.start", { time });

  return (
    <Card className={cn("gap-2", streak.atRisk && "[--px-frame-color:var(--primary)]")}>
      <p className="display-xs text-muted-foreground">{t("streak.title")}</p>
      <p className="flex items-end gap-3">
        <PixelFlame lit={lit} className="h-8 w-6.5 sm:h-10 sm:w-8" />
        <span className="display-lg tabular-nums sm:display-xl">{streak.current}</span>
        <span className="text-muted-foreground">{t("streak.days", { count: streak.current })}</span>
      </p>
      <p className={cn("text-xs", streak.atRisk ? "text-primary" : "text-muted-foreground")}>
        {status}
      </p>
      <p className="text-xs text-muted-foreground">
        {t("streak.best", { count: streak.best, min: formatMinutes(streak.minMinutes) })}
      </p>
    </Card>
  );
}

function TopGames({ games }: { games: Stats["topGames"] }) {
  const { t } = useTranslation("home");
  const max = games[0]?.minutes ?? 1;

  return (
    <section className="space-y-4">
      <h2 className="display-md">{t("top.title")}</h2>
      <ol className="space-y-3">
        {games.map((game) => (
          <li key={game.gameId}>
            <Link
              to="/game/$igdbId"
              params={{ igdbId: game.igdbId }}
              className="flex items-center gap-4 p-2 hover:bg-accent"
            >
              <GameCover
                name={game.name}
                imageId={game.coverImageId}
                size="thumb"
                className="w-10 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="truncate">{game.name}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {formatMinutes(game.minutes)}
                  </span>
                </div>
                <div className="m-0.5 h-3 bg-muted p-0.5" aria-hidden>
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${(game.minutes / max) * 100}%` }}
                  />
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
