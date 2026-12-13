import { Action, ActionPanel, Color, Icon, List } from "@raycast/api";
import { showFailureToast, useCachedPromise, useCachedState } from "@raycast/utils";
import { type ReactElement, useState } from "react";
import type { BacklogForecast, ForecastFinish, ForecastGame, ForecastQuery, ForecastSkipped } from "./api/types";
import { getForecast } from "./api/zerometro";
import { coverUrl, formatDate, formatMinutes, gameUrl, siteUrl } from "./lib/format";
import { startGame } from "./lib/start-game";
import { SyncSteamAction } from "./lib/sync-steam";

// As combinações do filtro: quais status entram e se a meta é só a história.
const VIEWS: Record<string, { title: string; query: ForecastQuery }> = {
  padrao: { title: "Jogando + Próximos", query: {} },
  historia: { title: "Só a história", query: { goal: "main" } },
  pausados: { title: "Com os Pausados", query: { statuses: ["playing", "backlog", "paused"] } },
  "pausados-historia": {
    title: "Com os Pausados, só a história",
    query: { statuses: ["playing", "backlog", "paused"], goal: "main" },
  },
};

const STATUS_LABELS = { playing: "Jogando", backlog: "Próximos", paused: "Pausado" } as const;

export default function Command() {
  const [view, setView] = useCachedState("previsao-visao", "padrao");
  // "E se eu largar esse?": jogos tirados da conta só nesta abertura do comando.
  const [exclude, setExclude] = useState<number[]>([]);
  const query = { ...(VIEWS[view] ?? VIEWS.padrao).query, exclude };
  const { data, isLoading, revalidate } = useCachedPromise((q: ForecastQuery) => getForecast(q), [query], {
    keepPreviousData: true,
    onError: (error) => {
      showFailureToast(error, { title: "Não deu para calcular a previsão" });
    },
  });

  const toggle = (gameId: number) =>
    setExclude((ids) => (ids.includes(gameId) ? ids.filter((id) => id !== gameId) : [...ids, gameId]));

  const gameActions = (game: { gameId: number; igdbId: number; name: string }, excluded: boolean) => (
    <ActionPanel>
      <Action
        title={excluded ? "Voltar Para a Conta" : "Tirar Da Conta"}
        icon={excluded ? Icon.PlusCircle : Icon.MinusCircle}
        onAction={() => toggle(game.gameId)}
      />
      <Action title="Iniciar Jogatina" icon={Icon.Play} onAction={() => startGame(game)} />
      <SyncSteamAction game={game} onSynced={revalidate} />
      <Action.OpenInBrowser title="Abrir Página" url={gameUrl(game.igdbId)} />
      {exclude.length > 0 && (
        <Action title="Voltar Todos Para a Conta" icon={Icon.ArrowCounterClockwise} onAction={() => setExclude([])} />
      )}
    </ActionPanel>
  );

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Filtrar jogos"
      searchBarAccessory={
        <List.Dropdown tooltip="O que entra na conta" value={view} onChange={setView}>
          {Object.entries(VIEWS).map(([value, { title }]) => (
            <List.Dropdown.Item key={value} title={title} value={value} />
          ))}
        </List.Dropdown>
      }
    >
      {data && (
        <>
          <List.Section title="Resumo">
            <Summary forecast={data} />
          </List.Section>
          <List.Section title="Na conta" subtitle={String(data.games.length)}>
            {data.games.map((game) => (
              <List.Item
                key={game.gameId}
                title={game.name}
                subtitle={statusLabel(game)}
                icon={coverUrl(game.coverImageId) ?? Icon.GameController}
                accessories={gameAccessories(game, data.today)}
                actions={gameActions(game, false)}
              />
            ))}
          </List.Section>
          <SkippedSection
            title="Sem estimativa de tempo"
            games={data.unknown}
            hint="Sem tempo no IGDB: defina uma meta em horas no site"
            actions={(g) => gameActions(g, false)}
          />
          <SkippedSection
            title="Fora da conta"
            games={data.excluded}
            hint="Tirado da conta"
            actions={(g) => gameActions(g, true)}
          />
          {data.endless.length > 0 && (
            <List.Section title="Sem fim (fora do ritmo)" subtitle={`${formatMinutes(data.endlessMinutesPerDay)}/dia`}>
              {data.endless.map((game) => (
                <List.Item
                  key={game.gameId}
                  title={game.name}
                  icon={coverUrl(game.coverImageId) ?? Icon.GameController}
                  accessories={[{ text: `${formatMinutes(game.minutesPerDay)}/dia`, icon: Icon.Clock }]}
                  actions={
                    <ActionPanel>
                      <Action.OpenInBrowser title="Abrir Página" url={gameUrl(game.igdbId)} />
                    </ActionPanel>
                  }
                />
              ))}
            </List.Section>
          )}
        </>
      )}
    </List>
  );
}

function Summary({ forecast }: { forecast: BacklogForecast }) {
  const { finish, optimistic, pessimistic, habit, withoutEndless, today } = forecast;
  const range =
    optimistic.on && pessimistic.on && optimistic.on !== pessimistic.on
      ? `entre ${formatDate(optimistic.on, today)} e ${formatDate(pessimistic.on, today)}`
      : undefined;
  const items = [
    <List.Item
      key="fim"
      title={finishTitle(finish, habit.days, today)}
      subtitle={range}
      icon={{ source: Icon.Flag, tintColor: Color.Orange }}
      accessories={[
        { text: `${formatMinutes(forecast.totalRemainingMinutes)} restantes`, tooltip: "Tempo que falta" },
        {
          text: `${formatMinutes(habit.dailyAverage)}/dia`,
          icon: Icon.Clock,
          tooltip: habit.sparse ? "Ritmo (pouco histórico ainda)" : "Ritmo das últimas 8 semanas",
        },
      ]}
      actions={
        <ActionPanel>
          <Action.OpenInBrowser title="Abrir Previsão No Site" url={siteUrl("/forecast")} />
        </ActionPanel>
      }
    />,
  ];
  if (withoutEndless?.on && withoutEndless.on !== finish.on) {
    items.push(
      <List.Item
        key="sem-fim"
        title={`Sem os jogos Sem fim: ${formatDate(withoutEndless.on, today)}`}
        subtitle={`se as ${formatMinutes(forecast.endlessMinutesPerDay)}/dia deles fossem para o backlog`}
        icon={Icon.LightBulb}
      />,
    );
  }
  return <>{items}</>;
}

function SkippedSection({
  title,
  games,
  hint,
  actions,
}: {
  title: string;
  games: ForecastSkipped[];
  hint: string;
  actions: (game: ForecastSkipped) => ReactElement;
}) {
  if (games.length === 0) return null;
  return (
    <List.Section title={title} subtitle={String(games.length)}>
      {games.map((game) => (
        <List.Item
          key={game.gameId}
          title={game.name}
          subtitle={statusLabel(game)}
          icon={coverUrl(game.coverImageId) ?? Icon.GameController}
          accessories={[{ text: hint }]}
          actions={actions(game)}
        />
      ))}
    </List.Section>
  );
}

function finishTitle(finish: ForecastFinish, habitDays: number, today?: string) {
  if (finish.on) return `Termina em ${formatDate(finish.on, today)}`;
  return habitDays === 0 ? "Sem sessões recentes para medir o ritmo" : "Passa de 3 anos no ritmo atual";
}

function statusLabel(game: { status: keyof typeof STATUS_LABELS; queueRank: number | null }) {
  return game.queueRank ? `${STATUS_LABELS[game.status]} · #${game.queueRank}` : STATUS_LABELS[game.status];
}

function gameAccessories(game: ForecastGame, today: string): List.Item.Accessory[] {
  const list: List.Item.Accessory[] = [
    {
      text: `${formatMinutes(game.remainingMinutes)} restantes`,
      tooltip: game.overtime
        ? "Já passou do tempo estimado: conta um resto mínimo"
        : `Meta: ${formatMinutes(game.targetMinutes)} (${game.source === "hours" ? "horas escolhidas" : "IGDB"})`,
    },
  ];
  if (game.startOn)
    list.push({ text: `começa ${formatDate(game.startOn, today)}`, tooltip: "Entra quando outro terminar" });
  list.push(
    game.finishOn
      ? { tag: { value: formatDate(game.finishOn, today), color: Color.Green }, tooltip: "Termina em" }
      : { tag: "> 3 anos" },
  );
  return list;
}
