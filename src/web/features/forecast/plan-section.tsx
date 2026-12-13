import { addDays } from "@shared/dates";
import {
  type BacklogForecast,
  type ForecastPlan,
  type PlanLevel,
  WEEKEND_WEIGHT_MAX,
  WEEKEND_WEIGHT_MIN,
  weekdayLabels,
} from "@shared/forecast";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { DateInput } from "@/components/date-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { currentLocale } from "@/lib/i18n";
import { formatDayCount, formatLongDate, formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ForecastPrefs } from "./forecast-view";

// "Quero zerar até…": o total dividido entre os dias até o prazo, com o fim de semana pesando
// mais (o peso do histórico ou o escolhido), comparado ao ritmo de cada dia da semana.

const QUICK_DAYS = [7, 15, 30, 60];

/** As chaves dos dias da semana (segunda primeiro), fixas para o tipo de `t`. */
const WEEKDAY_KEYS = [
  "fc.weekday.0",
  "fc.weekday.1",
  "fc.weekday.2",
  "fc.weekday.3",
  "fc.weekday.4",
  "fc.weekday.5",
  "fc.weekday.6",
] as const;

const levelClass: Record<PlanLevel, string> = {
  no_ritmo: "text-status-finished",
  acelerar: "text-status-backlog",
  puxado: "text-primary",
  inviavel: "text-destructive",
};

type LibT = TFunction<"library">;

interface PlanSectionProps {
  forecast: BacklogForecast;
  today: string;
  search: ForecastPrefs;
  onSearch: (patch: ForecastPrefs) => void;
}

export function PlanSection({ forecast, today, search, onSearch }: PlanSectionProps) {
  const { t } = useTranslation("library");
  const { plan } = forecast;
  return (
    <section className="space-y-4">
      <h2 className="display-md pt-4">{t("fc.plan.title")}</h2>
      <div className="flex flex-wrap items-center gap-2">
        {QUICK_DAYS.map((days) => {
          const date = addDays(today, days - 1);
          return (
            <Button
              key={days}
              type="button"
              size="sm"
              variant={plan?.deadline === date ? "default" : "outline"}
              aria-pressed={plan?.deadline === date}
              onClick={() => onSearch({ deadline: date })}
            >
              {t("fc.plan.days", { n: days })}
            </Button>
          );
        })}
        <DateInput
          aria-label={t("fc.plan.deadline")}
          value={search.deadline ?? ""}
          min={today}
          onChange={(value) => {
            if (value === "") onSearch({ deadline: undefined });
            else if (/^\d{4}-\d{2}-\d{2}$/.test(value) && value >= today)
              onSearch({ deadline: value });
          }}
          className="w-44"
        />
        {search.deadline && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => onSearch({ deadline: undefined })}
          >
            {t("fc.plan.clear")}
          </Button>
        )}
      </div>

      {plan === null ? (
        <p className="text-muted-foreground">{t("fc.plan.explain")}</p>
      ) : forecast.games.length === 0 ? (
        <p className="text-muted-foreground">{t("fc.noEstimateGames")}</p>
      ) : (
        <PlanResult forecast={forecast} plan={plan} search={search} onSearch={onSearch} />
      )}
    </section>
  );
}

function PlanResult({
  forecast,
  plan,
  search,
  onSearch,
}: {
  forecast: BacklogForecast;
  plan: ForecastPlan;
  search: ForecastPrefs;
  onSearch: (patch: ForecastPrefs) => void;
}) {
  const { t } = useTranslation("library");
  const { habit, today, finish } = forecast;
  const names = new Map(forecast.games.map((g) => [g.gameId, g.name]));
  const fits = plan.fitsByHabit.map((id) => names.get(id)!);
  const locale = currentLocale() === "en" ? "en-US" : "pt-BR";
  const intensity =
    plan.intensity === null
      ? ""
      : t("fc.plan.intensity", {
          x: plan.intensity.toLocaleString(locale, { maximumFractionDigits: 1 }),
        });
  return (
    <Card className="gap-5">
      <div className="space-y-1">
        <p className={cn("display-sm", levelClass[plan.level])}>
          {t(`fc.plan.level.${plan.level}`)}
        </p>
        <p className="text-muted-foreground">
          {t("fc.plan.summary", {
            count: plan.weekdays,
            total: formatMinutes(Math.round(forecast.totalRemainingMinutes)),
            days: formatDayCount(plan.days),
            date: formatLongDate(plan.deadline, today),
            weekdays: plan.weekdays,
            weekend: plan.weekendDays,
          })}
          {intensity}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="display-xs text-muted-foreground">{t("fc.plan.weekdaysTitle")}</p>
          <p className="display-md tabular-nums">
            {formatMinutes(Math.round(plan.weekdayMinutes))}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("fc.plan.perDayToday", { time: formatMinutes(Math.round(habit.weekdayAverage)) })}
          </p>
        </div>
        <div>
          <p className="display-xs text-muted-foreground">{t("fc.plan.weekendTitle")}</p>
          <p className="display-md tabular-nums">
            {formatMinutes(Math.round(plan.weekendMinutes))}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("fc.plan.perDayToday", { time: formatMinutes(Math.round(habit.weekendAverage)) })}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p>
            {t("fc.plan.weekendWorth")} <strong>{formatWeight(plan.weekendWeight)}</strong>{" "}
            {t("fc.plan.weekendWorthB")}
            {plan.weekendWeightFromHabit && (
              <span className="text-muted-foreground">{t("fc.plan.fromHabit")}</span>
            )}
          </p>
          {search.weight !== undefined && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onSearch({ weight: undefined })}
            >
              {t("fc.plan.useHabit", { weight: formatWeight(habit.weekendWeight) })}
            </Button>
          )}
        </div>
        <Slider
          thumbLabel={t("fc.plan.weightThumb")}
          min={WEEKEND_WEIGHT_MIN}
          max={WEEKEND_WEIGHT_MAX}
          step={0.5}
          value={[plan.weekendWeight]}
          onValueChange={([value]) => onSearch({ weight: value })}
        />
      </div>

      <WeekBars plan={plan.perWeekday} habit={habit.perWeekday} t={t} />

      <div className="space-y-1 text-sm">
        {plan.level !== "no_ritmo" && (
          <>
            <p>
              {t("fc.plan.atPace", {
                fits:
                  fits.length === 0
                    ? t("fc.plan.fitsNone")
                    : t("fc.plan.fitsSome", { names: joinNames(fits, t) }),
              })}
              {finish.on && t("fc.plan.allFinish", { date: formatLongDate(finish.on, today) })}
            </p>
            <p className="text-muted-foreground">{t("fc.plan.relieve")}</p>
          </>
        )}
      </div>
    </Card>
  );
}

/** Colunas de segunda a domingo: o plano ao lado do que você joga hoje em cada dia. */
function WeekBars({ plan, habit, t }: { plan: number[]; habit: number[]; t: LibT }) {
  const max = Math.max(1, ...plan, ...habit);
  return (
    <figure className="space-y-2">
      <div className="grid h-32 grid-cols-7 items-end gap-2" aria-hidden>
        {weekdayLabels.map((_, w) => (
          <div key={WEEKDAY_KEYS[w]} className="flex h-full items-end justify-center gap-0.5">
            <div
              className="w-1/3 bg-muted-foreground/40"
              style={{ height: `${(habit[w]! / max) * 100}%` }}
            />
            <div className="w-1/3 bg-primary" style={{ height: `${(plan[w]! / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground">
        {weekdayLabels.map((_, w) => (
          <span key={WEEKDAY_KEYS[w]}>{t(WEEKDAY_KEYS[w]!)}</span>
        ))}
      </div>
      <figcaption className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 bg-primary" /> {t("fc.plan.legendPlan")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 bg-muted-foreground/40" />{" "}
          {t("fc.plan.legendHabit")}
        </span>
      </figcaption>
      {/* sr-only na div: numa <table> o width de 1px não vale e ela alarga a página. */}
      <div className="sr-only">
        <table>
          <caption>{t("fc.plan.tableCaption")}</caption>
          <tbody>
            {weekdayLabels.map((_, w) => (
              <tr key={WEEKDAY_KEYS[w]}>
                <th scope="row">{t(WEEKDAY_KEYS[w]!)}</th>
                <td>{t("fc.plan.rowPlan", { time: formatMinutes(Math.round(plan[w]!)) })}</td>
                <td>{t("fc.plan.rowHabit", { time: formatMinutes(Math.round(habit[w]!)) })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function formatWeight(weight: number): string {
  const locale = currentLocale() === "en" ? "en-US" : "pt-BR";
  return `${weight.toLocaleString(locale, { maximumFractionDigits: 1 })}×`;
}

function joinNames(names: string[], t: LibT): string {
  return names.length === 1
    ? names[0]!
    : `${names.slice(0, -1).join(t("fc.and"))}${t("fc.and")}${names.at(-1)}`;
}
