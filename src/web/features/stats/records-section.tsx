import { Link } from "@tanstack/react-router";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { FinishedGame, Records } from "@shared/stats";
import { formatScore } from "@shared/ratings";
import { GameCover } from "@/components/game-cover";
import { Card } from "@/components/ui/card";
import { currentLocale } from "@/lib/i18n";
import { formatDate, formatMinutes } from "@/lib/format";
import { ColumnChart } from "./column-chart";
import { StatTile } from "./stat-tile";

// Recordes do período, zerados por mês e cada zerado comparado ao tempo da história no IGDB.

const intlLocale = () => (currentLocale() === "en" ? "en-US" : "pt-BR");
const monthShortText = (month: string) =>
  new Intl.DateTimeFormat(intlLocale(), { month: "short", timeZone: "UTC" })
    .format(new Date(`${month}-01T00:00:00Z`))
    .replace(".", "");
const monthLongText = (month: string) =>
  new Intl.DateTimeFormat(intlLocale(), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
const ratioText = (ratio: number) =>
  new Intl.NumberFormat(intlLocale(), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(ratio);

type RecT = TFunction<"library">;

/** 1,18 → "18% a mais que a história no IGDB"; 0,8 → "20% mais rápido que…". */
function paceText(ratio: number, t: RecT): string {
  const diff = Math.round(Math.abs(ratio - 1) * 100);
  if (diff === 0) return t("rc.paceSame");
  return ratio > 1 ? t("rc.paceMore", { n: diff }) : t("rc.paceLess", { n: diff });
}

export function RecordsSection({ records }: { records: Records }) {
  const { t } = useTranslation("library");
  const { longestSession, bestDay, bestWeek, paceRatio } = records;

  return (
    <section className="space-y-4" aria-labelledby="recordes">
      <h2 id="recordes" className="display-md">
        {t("rc.title")}
      </h2>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-4">
        <StatTile
          label={t("rc.longest")}
          value={longestSession ? formatMinutes(longestSession.minutes) : "—"}
          hint={
            longestSession ? (
              <>
                <Link
                  to="/game/$igdbId"
                  params={{ igdbId: longestSession.igdbId }}
                  className="underline decoration-dotted underline-offset-4 hover:text-foreground"
                >
                  {longestSession.name}
                </Link>
                , {formatDate(longestSession.playedOn)}
              </>
            ) : (
              t("rc.noSession")
            )
          }
        />
        <StatTile
          label={t("rc.bestDay")}
          value={bestDay ? formatMinutes(bestDay.minutes) : "—"}
          hint={bestDay ? formatDate(bestDay.date) : t("rc.noSession")}
        />
        <StatTile
          label={t("rc.bestWeek")}
          value={bestWeek ? formatMinutes(bestWeek.minutes) : "—"}
          hint={
            bestWeek ? t("rc.weekOf", { date: formatDate(bestWeek.weekStart) }) : t("rc.noSession")
          }
        />
        <StatTile
          label={t("rc.pace")}
          value={paceRatio === null ? "—" : `${ratioText(paceRatio)}×`}
          hint={paceRatio === null ? t("rc.paceNone") : paceText(paceRatio, t)}
        />
      </div>

      <div className="grid grid-cols-1 gap-x-4 gap-y-6 lg:grid-cols-2">
        <Card className="gap-3">
          <div>
            <h3 className="display-xs text-muted-foreground">{t("rc.byMonth")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {records.finished.length === 0
                ? t("rc.none")
                : t("rc.inPeriod", { summary: finishedSummaryText(records.finishedSummary, t) })}
            </p>
          </div>
          <ColumnChart
            unit="games"
            caption={t("rc.chartCaption")}
            data={records.finishedByMonth.map(({ month, count }) => ({
              key: month,
              label: monthShortText(month),
              value: count,
              title: monthLongText(month),
            }))}
          />
        </Card>

        <Card className="gap-4">
          <div>
            <h3 className="display-xs text-muted-foreground">{t("rc.finishedTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t("rc.finishedHelp")}</p>
          </div>
          {records.finished.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("rc.none")}</p>
          ) : (
            <ol className="space-y-2">
              {records.finished.map((game) => (
                <FinishedRow key={game.gameId} game={game} />
              ))}
            </ol>
          )}
        </Card>
      </div>
    </section>
  );
}

/** "3 jogos zerados · 1 replay · 1 no 100%" (só as partes que existem). */
function finishedSummaryText({ games, replays, full }: Records["finishedSummary"], t: RecT) {
  return [
    t("rc.games", { count: games, n: games }),
    replays > 0 && t("rc.replays", { count: replays, n: replays }),
    full > 0 && t("rc.full", { n: full }),
  ]
    .filter(Boolean)
    .join(" · ");
}

function FinishedRow({ game }: { game: FinishedGame }) {
  const { t } = useTranslation("library");
  const ratio = game.storyMinutes ? game.minutesPlayed / game.storyMinutes : null;
  return (
    <li>
      <Link
        to="/game/$igdbId"
        params={{ igdbId: game.igdbId }}
        className="-m-1 flex items-center gap-3 p-1 hover:bg-accent"
      >
        <GameCover
          name={game.name}
          imageId={game.coverImageId}
          size="thumb"
          className="w-8 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate">{game.name}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(game.completedOn)}
            {game.type !== "main" && ` · ${t(`fr.done.${game.type}`)}`}
            {game.replays > 0 && ` · ${t("rc.replay")}`}
            {game.rating !== null &&
              t("rc.rating", { score: formatScore(game.rating, currentLocale()) })}
          </p>
        </div>
        <div className="shrink-0 text-right text-xs text-muted-foreground tabular-nums">
          <p className="text-sm text-foreground">{formatMinutes(game.minutesPlayed)}</p>
          {game.storyMinutes === null ? (
            <p>{t("rc.noIgdb")}</p>
          ) : (
            <p>
              {/* No celular, só a razão: o nome do jogo precisa do espaço. */}
              <span className="max-sm:hidden">
                {t("rc.igdbTime", { time: formatMinutes(game.storyMinutes) })} ·{" "}
              </span>
              {ratioText(ratio!)}×<span className="sm:hidden">{t("rc.ratioMobile")}</span>
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}
