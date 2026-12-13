import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { todayIn } from "@shared/dates";
import { type CompletionType, completionTypes } from "@shared/domain";
import {
  type BacklogForecast,
  DEFAULT_FORECAST_STATUSES,
  type ForecastHistory,
  type ForecastStatus,
  forecastBacklog,
  forecastStatuses,
} from "@shared/forecast";
import type { LibraryItem } from "@shared/library";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { StatTile } from "@/features/stats/stat-tile";
import { formatDayCount, formatLongDate, formatMinutes } from "@/lib/format";
import { ForecastGames } from "./forecast-games";
import { PlanSection } from "./plan-section";

// Previsão do backlog: a conta roda no aparelho (`forecastBacklog`, a mesma do MCP), então muda
// na hora ao trocar filtros, prazo, peso do fim de semana ou a ordem da fila, e funciona offline.

export interface ForecastPrefs {
  /** Sem ele, `DEFAULT_FORECAST_STATUSES` (Jogando e Próximos). */
  include?: ForecastStatus[];
  goal?: CompletionType;
  deadline?: string;
  weight?: number;
}

interface ForecastViewProps {
  items: LibraryItem[];
  history: ForecastHistory;
  search: ForecastPrefs;
  onSearch: (patch: ForecastPrefs) => void;
}

export function ForecastView({ items, history, search, onSearch }: ForecastViewProps) {
  const { t } = useTranslation("library");
  const today = todayIn();
  /** "E se eu largar esse?": fica só nesta tela. */
  const [exclude, setExclude] = useState<number[]>([]);
  const deadline = search.deadline && search.deadline >= today ? search.deadline : undefined;
  const { goal, weight } = search;
  const statuses = search.include ?? DEFAULT_FORECAST_STATUSES;
  // Chave estável para o memo (o array da URL é novo a cada navegação).
  const statusKey = statuses.join();

  const forecast = useMemo(
    () =>
      forecastBacklog(items, history, {
        today,
        statuses: statusKey.split(",") as ForecastStatus[],
        goal,
        deadline,
        weekendWeight: weight,
        exclude,
      }),
    [items, history, today, statusKey, goal, deadline, weight, exclude],
  );

  const toggleExclude = (gameId: number) =>
    setExclude((ids) =>
      ids.includes(gameId) ? ids.filter((id) => id !== gameId) : [...ids, gameId],
    );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <StatusToggles
          selected={statuses}
          onChange={(next) => {
            const isDefault =
              next.length === DEFAULT_FORECAST_STATUSES.length &&
              DEFAULT_FORECAST_STATUSES.every((s) => next.includes(s));
            onSearch({ include: isDefault ? undefined : next });
          }}
        />
        <NativeSelect
          aria-label="Meta"
          value={search.goal ?? ""}
          onChange={(e) => onSearch({ goal: (e.target.value || undefined) as CompletionType })}
          className="w-60 max-w-full"
        >
          <option value="">{t("fc.goalEach")}</option>
          {completionTypes.map((type) => (
            <option key={type} value={type}>
              {t("fc.goalAll", { goal: t(`fc.goal.${type}`) })}
            </option>
          ))}
        </NativeSelect>
      </div>

      <Summary forecast={forecast} />
      <EndlessNote forecast={forecast} />
      <PlanSection forecast={forecast} today={today} search={search} onSearch={onSearch} />
      <ForecastGames
        items={items}
        forecast={forecast}
        statuses={statuses}
        onToggleExclude={toggleExclude}
      />
    </div>
  );
}

/** Quais status entram na conta (só a visualização: nenhum status muda). Ao menos um fica ligado. */
function StatusToggles({
  selected,
  onChange,
}: {
  selected: readonly ForecastStatus[];
  onChange: (next: ForecastStatus[]) => void;
}) {
  const { t } = useTranslation("library");
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">{t("fc.statusesAria")}</legend>
      {forecastStatuses.map((status) => {
        const on = selected.includes(status);
        const last = on && selected.length === 1;
        return (
          <Button
            key={status}
            type="button"
            size="sm"
            variant={on ? "default" : "outline"}
            aria-pressed={on}
            // Não `disabled`: o botão apagado pareceria desligado, e ele está na conta.
            aria-disabled={last}
            title={last ? t("fc.atLeastOne") : undefined}
            onClick={() => {
              if (last) return;
              // Na ordem de `forecastStatuses`, para a URL não mudar com a ordem dos cliques.
              onChange(forecastStatuses.filter((s) => (s === status ? !on : selected.includes(s))));
            }}
          >
            {t(`fc.toggle.${status}`)}
          </Button>
        );
      })}
    </fieldset>
  );
}

function Summary({ forecast }: { forecast: BacklogForecast }) {
  const { t } = useTranslation("library");
  const { finish, optimistic, pessimistic, habit, games, unknown, today } = forecast;
  const range =
    optimistic.on && pessimistic.on && optimistic.on !== pessimistic.on
      ? t("fc.range", {
          from: formatLongDate(optimistic.on, today),
          to: formatLongDate(pessimistic.on, today),
        })
      : "";
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      <StatTile
        label={t("fc.left")}
        value={formatMinutes(Math.round(forecast.totalRemainingMinutes))}
        hint={
          t("fc.gamesInAccount", { count: games.length, n: games.length }) +
          (unknown.length > 0 ? t("fc.noEstimate", { n: unknown.length }) : "")
        }
      />
      <StatTile
        label={t("fc.pace")}
        value={
          games.length === 0 ? t("fc.nothing") : finish.on ? formatLongDate(finish.on, today) : "—"
        }
        hint={
          games.length === 0
            ? t("fc.noEstimateGames")
            : finish.days
              ? t("fc.inDays", { days: formatDayCount(finish.days), range })
              : habit.days === 0 || habit.dailyAverage === 0
                ? t("fc.noSessions")
                : t("fc.over3Years")
        }
      />
      <StatTile
        label={t("fc.yourPace")}
        value={t("fc.perDay", { time: formatMinutes(Math.round(habit.dailyAverage)) })}
        hint={
          habit.sparse
            ? t("fc.sparse")
            : t("fc.paceBreakdown", {
                weekday: formatMinutes(Math.round(habit.weekdayAverage)),
                weekend: formatMinutes(Math.round(habit.weekendAverage)),
              })
        }
      />
    </div>
  );
}

/** O tempo dos jogos Sem fim fica fora do ritmo: mostra quanto e o que mudaria sem ele. */
function EndlessNote({ forecast }: { forecast: BacklogForecast }) {
  const { t } = useTranslation("library");
  const { endless, withoutEndless, finish, today } = forecast;
  if (endless.length === 0) return null;
  const names = endless.map((e) => e.name);
  const list =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(t("fc.and"))}${t("fc.and")}${names.at(-1)}`;
  const saved =
    finish.days !== null && withoutEndless?.days != null ? finish.days - withoutEndless.days : null;
  return (
    <Card className="gap-2 pt-4 [--px-frame-color:var(--status-endless)]">
      <h2 className="display-xs text-muted-foreground">{t("fc.endlessTitle")}</h2>
      <p>
        {t("fc.endlessTakes", { list, count: names.length })}{" "}
        <strong>
          {t("fc.endlessPerDay", {
            time: formatMinutes(Math.round(forecast.endlessMinutesPerDay)),
          })}
        </strong>
        {t("fc.endlessTail")}
      </p>
      {withoutEndless?.on && (
        <p className="text-muted-foreground">
          {t("fc.withoutEnd", {
            count: names.length,
            date: formatLongDate(withoutEndless.on, today),
            saved:
              saved !== null && saved > 0
                ? t("fc.savedBefore", { days: formatDayCount(saved) })
                : "",
          })}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {endless.map((e) => (
          <Button key={e.gameId} asChild size="sm" variant="outline">
            <Link to="/game/$igdbId" params={{ igdbId: e.igdbId }}>
              {e.name}
            </Link>
          </Button>
        ))}
      </div>
    </Card>
  );
}
