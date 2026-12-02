import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { todayIn } from "@shared/dates";
import { type CompletionType, completionTypeLabels, completionTypes } from "@shared/domain";
import { type BacklogForecast, type ForecastHistory, forecastBacklog } from "@shared/forecast";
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
  pausados?: boolean;
  meta?: CompletionType;
  prazo?: string;
  peso?: number;
}

interface ForecastViewProps {
  items: LibraryItem[];
  history: ForecastHistory;
  search: ForecastPrefs;
  onSearch: (patch: ForecastPrefs) => void;
}

export function ForecastView({ items, history, search, onSearch }: ForecastViewProps) {
  const today = todayIn();
  /** "E se eu largar esse?": fica só nesta tela. */
  const [exclude, setExclude] = useState<number[]>([]);
  const deadline = search.prazo && search.prazo >= today ? search.prazo : undefined;
  const { pausados, meta, peso } = search;

  const forecast = useMemo(
    () =>
      forecastBacklog(items, history, {
        today,
        statuses: pausados ? ["playing", "backlog", "paused"] : ["playing", "backlog"],
        goal: meta,
        deadline,
        weekendWeight: peso,
        exclude,
      }),
    [items, history, today, pausados, meta, deadline, peso, exclude],
  );

  const toggleExclude = (gameId: number) =>
    setExclude((ids) =>
      ids.includes(gameId) ? ids.filter((id) => id !== gameId) : [...ids, gameId],
    );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          variant={search.pausados ? "default" : "outline"}
          aria-pressed={!!search.pausados}
          onClick={() => onSearch({ pausados: search.pausados ? undefined : true })}
        >
          Incluir pausados
        </Button>
        <NativeSelect
          aria-label="Meta"
          value={search.meta ?? ""}
          onChange={(e) => onSearch({ meta: (e.target.value || undefined) as CompletionType })}
          className="w-60 max-w-full"
        >
          <option value="">Meta de cada jogo</option>
          {completionTypes.map((type) => (
            <option key={type} value={type}>
              Todos: {completionTypeLabels[type]}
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
        includePaused={!!search.pausados}
        onToggleExclude={toggleExclude}
      />
    </div>
  );
}

function Summary({ forecast }: { forecast: BacklogForecast }) {
  const { finish, optimistic, pessimistic, habit, games, unknown, today } = forecast;
  const range =
    optimistic.on && pessimistic.on && optimistic.on !== pessimistic.on
      ? ` · entre ${formatLongDate(optimistic.on, today)} e ${formatLongDate(pessimistic.on, today)}`
      : "";
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      <StatTile
        label="Falta"
        value={formatMinutes(Math.round(forecast.totalRemainingMinutes))}
        hint={
          `${games.length} ${games.length === 1 ? "jogo" : "jogos"} na conta` +
          (unknown.length > 0 ? ` · ${unknown.length} sem estimativa` : "")
        }
      />
      <StatTile
        label="No seu ritmo"
        value={games.length === 0 ? "Nada" : finish.on ? formatLongDate(finish.on, today) : "—"}
        hint={
          games.length === 0
            ? "Nenhum jogo com estimativa na conta"
            : finish.days
              ? `Em ${formatDayCount(finish.days)}${range}`
              : habit.days === 0 || habit.dailyAverage === 0
                ? "Sem sessões nas últimas 8 semanas para medir o ritmo"
                : "Mais de 3 anos no ritmo atual"
        }
      />
      <StatTile
        label="Seu ritmo"
        value={`${formatMinutes(Math.round(habit.dailyAverage))}/dia`}
        hint={
          habit.sparse
            ? "Pouco histórico ainda: a média de todos os dias"
            : `Dias úteis: ${formatMinutes(Math.round(habit.weekdayAverage))} · fim de semana: ${formatMinutes(Math.round(habit.weekendAverage))} (últimas 8 semanas)`
        }
      />
    </div>
  );
}

/** O tempo dos jogos Sem fim fica fora do ritmo: mostra quanto e o que mudaria sem ele. */
function EndlessNote({ forecast }: { forecast: BacklogForecast }) {
  const { endless, withoutEndless, finish, today } = forecast;
  if (endless.length === 0) return null;
  const names = endless.map((e) => e.name);
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
  const saved =
    finish.days !== null && withoutEndless?.days != null ? finish.days - withoutEndless.days : null;
  return (
    <Card className="gap-2 [--px-frame-color:var(--status-endless)]">
      <h2 className="display-xs text-muted-foreground">Jogos sem fim</h2>
      <p>
        {list} {names.length === 1 ? "levou" : "levaram"}{" "}
        <strong>{formatMinutes(Math.round(forecast.endlessMinutesPerDay))} por dia</strong> nas
        últimas semanas. Esse tempo não entra no ritmo do backlog.
      </p>
      {withoutEndless?.on && (
        <p className="text-muted-foreground">
          Deixando {names.length === 1 ? "ele" : "eles"} de lado, você termina em{" "}
          {formatLongDate(withoutEndless.on, today)}
          {saved !== null && saved > 0 && ` (${formatDayCount(saved)} antes)`}.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {endless.map((e) => (
          <Button key={e.gameId} asChild size="sm" variant="outline">
            <Link to="/jogo/$igdbId" params={{ igdbId: e.igdbId }}>
              {e.name}
            </Link>
          </Button>
        ))}
      </div>
    </Card>
  );
}
