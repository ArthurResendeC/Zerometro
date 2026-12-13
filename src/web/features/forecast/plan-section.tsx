import { addDays } from "@shared/dates";
import {
  type BacklogForecast,
  type ForecastPlan,
  type PlanLevel,
  planLevelLabels,
  WEEKEND_WEIGHT_MAX,
  WEEKEND_WEIGHT_MIN,
  weekdayLabels,
} from "@shared/forecast";
import { DateInput } from "@/components/date-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { formatDayCount, formatLongDate, formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ForecastPrefs } from "./forecast-view";

// "Quero zerar até…": o total dividido entre os dias até o prazo, com o fim de semana pesando
// mais (o peso do histórico ou o escolhido), comparado ao ritmo de cada dia da semana.

const QUICK_DAYS = [7, 15, 30, 60];

const levelClass: Record<PlanLevel, string> = {
  no_ritmo: "text-status-finished",
  acelerar: "text-status-backlog",
  puxado: "text-primary",
  inviavel: "text-destructive",
};

interface PlanSectionProps {
  forecast: BacklogForecast;
  today: string;
  search: ForecastPrefs;
  onSearch: (patch: ForecastPrefs) => void;
}

export function PlanSection({ forecast, today, search, onSearch }: PlanSectionProps) {
  const { plan } = forecast;
  return (
    <section className="space-y-4">
      <h2 className="display-md pt-4">Quero zerar até…</h2>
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
              {days} dias
            </Button>
          );
        })}
        <DateInput
          aria-label="Prazo"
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
            Limpar
          </Button>
        )}
      </div>

      {plan === null ? (
        <p className="text-muted-foreground">
          Escolha um prazo para ver quanto precisaria jogar por dia, intensificando nos fins de
          semana.
        </p>
      ) : forecast.games.length === 0 ? (
        <p className="text-muted-foreground">Nenhum jogo com estimativa na conta.</p>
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
  const { habit, today, finish } = forecast;
  const names = new Map(forecast.games.map((g) => [g.gameId, g.name]));
  const fits = plan.fitsByHabit.map((id) => names.get(id)!);
  return (
    <Card className="gap-5">
      <div className="space-y-1">
        <p className={cn("display-sm", levelClass[plan.level])}>{planLevelLabels[plan.level]}</p>
        <p className="text-muted-foreground">
          {formatMinutes(Math.round(forecast.totalRemainingMinutes))} em {formatDayCount(plan.days)}{" "}
          até {formatLongDate(plan.deadline, today)} ({plan.weekdays}{" "}
          {plan.weekdays === 1 ? "dia útil" : "dias úteis"} e {plan.weekendDays} de fim de semana)
          {plan.intensity !== null &&
            ` · ${plan.intensity.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}× o seu ritmo`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="display-xs text-muted-foreground">Dias úteis</p>
          <p className="display-md tabular-nums">
            {formatMinutes(Math.round(plan.weekdayMinutes))}
          </p>
          <p className="text-xs text-muted-foreground">
            por dia · hoje você joga {formatMinutes(Math.round(habit.weekdayAverage))}
          </p>
        </div>
        <div>
          <p className="display-xs text-muted-foreground">Sábado e domingo</p>
          <p className="display-md tabular-nums">
            {formatMinutes(Math.round(plan.weekendMinutes))}
          </p>
          <p className="text-xs text-muted-foreground">
            por dia · hoje você joga {formatMinutes(Math.round(habit.weekendAverage))}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p>
            Um dia de fim de semana vale <strong>{formatWeight(plan.weekendWeight)}</strong> um dia
            útil
            {plan.weekendWeightFromHabit && (
              <span className="text-muted-foreground"> (o seu histórico)</span>
            )}
          </p>
          {search.weight !== undefined && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onSearch({ weight: undefined })}
            >
              Usar o do histórico ({formatWeight(habit.weekendWeight)})
            </Button>
          )}
        </div>
        <Slider
          thumbLabel="Peso do fim de semana"
          min={WEEKEND_WEIGHT_MIN}
          max={WEEKEND_WEIGHT_MAX}
          step={0.5}
          value={[plan.weekendWeight]}
          onValueChange={([value]) => onSearch({ weight: value })}
        />
      </div>

      <WeekBars plan={plan.perWeekday} habit={habit.perWeekday} />

      <div className="space-y-1 text-sm">
        {plan.level !== "no_ritmo" && (
          <>
            <p>
              No seu ritmo, até o prazo{" "}
              {fits.length === 0
                ? "nenhum desses jogos termina"
                : `dá para zerar ${joinNames(fits)}`}
              .{finish.on && ` Tudo termina em ${formatLongDate(finish.on, today)}.`}
            </p>
            <p className="text-muted-foreground">
              Para aliviar: tire jogos da conta na lista abaixo, mire só a história (Meta) ou
              aumente o prazo.
            </p>
          </>
        )}
      </div>
    </Card>
  );
}

/** Colunas de segunda a domingo: o plano ao lado do que você joga hoje em cada dia. */
function WeekBars({ plan, habit }: { plan: number[]; habit: number[] }) {
  const max = Math.max(1, ...plan, ...habit);
  return (
    <figure className="space-y-2">
      <div className="grid h-32 grid-cols-7 items-end gap-2" aria-hidden>
        {weekdayLabels.map((label, w) => (
          <div key={label} className="flex h-full items-end justify-center gap-0.5">
            <div
              className="w-1/3 bg-muted-foreground/40"
              style={{ height: `${(habit[w]! / max) * 100}%` }}
            />
            <div className="w-1/3 bg-primary" style={{ height: `${(plan[w]! / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground">
        {weekdayLabels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <figcaption className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 bg-primary" /> Plano
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 bg-muted-foreground/40" /> Seu ritmo
        </span>
      </figcaption>
      {/* sr-only na div: numa <table> o width de 1px não vale e ela alarga a página. */}
      <div className="sr-only">
        <table>
          <caption>Minutos por dia da semana: plano e ritmo atual</caption>
          <tbody>
            {weekdayLabels.map((label, w) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>Plano: {formatMinutes(Math.round(plan[w]!))}</td>
                <td>Ritmo: {formatMinutes(Math.round(habit[w]!))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function formatWeight(weight: number): string {
  return `${weight.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}×`;
}

function joinNames(names: string[]): string {
  return names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}
