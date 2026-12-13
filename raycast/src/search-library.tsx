import { Action, ActionPanel, Color, Icon, List, Toast, showToast, Keyboard } from "@raycast/api";
import { showFailureToast, useCachedPromise, useCachedState } from "@raycast/utils";
import {
  type CompletionType,
  type GameStatus,
  type LibraryItem,
  completionTypeLabels,
  gameStatusLabels,
  progressGoalLabels,
} from "./api/types";
import { listLibrary, markCompleted, setStatus } from "./api/zerometro";
import { coverUrl, formatDate, formatMinutes, formatSeconds, gameUrl } from "./lib/format";
import { startGame } from "./lib/start-game";
import { SyncSteamAction } from "./lib/sync-steam";

const STATUSES = Object.keys(gameStatusLabels) as GameStatus[];
const ALL = "all";
type Filter = GameStatus | typeof ALL;

export default function Command() {
  const [filter, setFilter] = useCachedState<Filter>("biblioteca-filtro", "playing");
  const [showDetail, setShowDetail] = useCachedState("biblioteca-detalhe", true);
  const { data, isLoading, mutate, revalidate } = useCachedPromise(
    async (status: Filter) => (await listLibrary(status === ALL ? undefined : status)).items,
    [filter],
    {
      keepPreviousData: true,
      onError: (error) => {
        showFailureToast(error, { title: "Não deu para carregar a biblioteca" });
      },
    },
  );
  // "Todos" deixa os arquivados de fora, como na biblioteca do site.
  const games = (data ?? []).filter((g) => filter !== ALL || g.status !== "archived");

  async function changeStatus(game: LibraryItem, status: GameStatus) {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Movendo ${game.name}…` });
    try {
      await mutate(setStatus(game.gameId, status));
      toast.style = Toast.Style.Success;
      toast.title = `${game.name} → ${gameStatusLabels[status]}`;
    } catch (error) {
      await showFailureToast(error, { title: "Não deu para mudar o status" });
    }
  }

  async function complete(game: LibraryItem, type: CompletionType) {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Marcando ${game.name}…` });
    try {
      await mutate(markCompleted(game.gameId, type));
      toast.style = Toast.Style.Success;
      toast.title = `🏆 ${game.name} zerado (${completionTypeLabels[type]})`;
    } catch (error) {
      await showFailureToast(error, { title: "Não deu para marcar como zerado" });
    }
  }

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={showDetail && games.length > 0}
      searchBarPlaceholder="Buscar na biblioteca"
      searchBarAccessory={
        <List.Dropdown tooltip="Status" value={filter} onChange={(value) => setFilter(value as Filter)}>
          {STATUSES.map((status) => (
            <List.Dropdown.Item key={status} title={gameStatusLabels[status]} value={status} />
          ))}
          <List.Dropdown.Item title="Todos" value={ALL} />
        </List.Dropdown>
      }
    >
      <List.EmptyView icon={Icon.GameController} title="Nenhum jogo aqui" />
      {games.map((game) => (
        <List.Item
          key={game.gameId}
          title={game.name}
          icon={coverUrl(game.coverImageId) ?? Icon.GameController}
          keywords={[game.platformPlayed, ...game.genres].filter((k): k is string => !!k)}
          accessories={showDetail ? undefined : accessories(game, filter)}
          detail={<GameDetail game={game} />}
          actions={
            <ActionPanel>
              <Action title="Iniciar Jogatina" icon={Icon.Play} onAction={() => startGame(game)} />
              <Action
                title={showDetail ? "Esconder Detalhes" : "Mostrar Detalhes"}
                icon={Icon.Sidebar}
                shortcut={{ macOS: { modifiers: ["cmd"], key: "d" }, Windows: { modifiers: ["ctrl"], key: "d" } }}
                onAction={() => setShowDetail(!showDetail)}
              />
              <ActionPanel.Submenu title="Mudar Status" icon={Icon.Switch} shortcut={Keyboard.Shortcut.Common.Save}>
                {STATUSES.filter((s) => s !== game.status).map((status) => (
                  <Action key={status} title={gameStatusLabels[status]} onAction={() => changeStatus(game, status)} />
                ))}
              </ActionPanel.Submenu>
              <ActionPanel.Submenu title="Marcar Como Zerado" icon={Icon.Trophy}>
                {(Object.keys(completionTypeLabels) as CompletionType[]).map((type) => (
                  <Action key={type} title={completionTypeLabels[type]} onAction={() => complete(game, type)} />
                ))}
              </ActionPanel.Submenu>
              <SyncSteamAction game={game} onSynced={revalidate} />
              <Action.OpenInBrowser title="Abrir Página" url={gameUrl(game.igdbId)} />
              <Action.CopyToClipboard title="Copiar Nome" content={game.name} />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}

function accessories(game: LibraryItem, filter: Filter): List.Item.Accessory[] {
  const list: List.Item.Accessory[] = [];
  if (filter === ALL) list.push({ tag: gameStatusLabels[game.status] });
  if (game.progress !== null) list.push({ text: percent(game.progress), tooltip: "Progresso" });
  if (game.minutesPlayed > 0) {
    list.push({ text: formatMinutes(game.minutesPlayed), icon: Icon.Clock, tooltip: "Tempo jogado" });
  }
  return list;
}

function GameDetail({ game }: { game: LibraryItem }) {
  const cover = coverUrl(game.coverImageId, "cover_big");
  const ttb = game.timeToBeat;
  const ttbParts = [
    ttb?.mainSec && `História ${formatSeconds(ttb.mainSec)}`,
    ttb?.extraSec && `+ extras ${formatSeconds(ttb.extraSec)}`,
    ttb?.completeSec && `100% ${formatSeconds(ttb.completeSec)}`,
  ].filter(Boolean);
  const markdown = [
    cover ? `<img src="${cover}" height="190" />` : "",
    game.lastNote ? `**Onde parei** (${formatDate(game.lastNote.playedOn)}): ${game.lastNote.note}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <List.Item.Detail
      markdown={markdown}
      metadata={
        <List.Item.Detail.Metadata>
          <List.Item.Detail.Metadata.TagList title="Status">
            <List.Item.Detail.Metadata.TagList.Item
              text={game.displayState === "postgame" ? "Pós-jogo" : gameStatusLabels[game.status]}
              color={game.status === "playing" ? Color.Green : undefined}
            />
          </List.Item.Detail.Metadata.TagList>
          {game.platformPlayed && <List.Item.Detail.Metadata.Label title="Plataforma" text={game.platformPlayed} />}
          <List.Item.Detail.Metadata.Label
            title="Jogado"
            text={`${formatMinutes(game.minutesPlayed)} · ${game.sessionsCount} ${game.sessionsCount === 1 ? "sessão" : "sessões"}`}
          />
          {game.lastPlayedOn && (
            <List.Item.Detail.Metadata.Label title="Última sessão" text={formatDate(game.lastPlayedOn)} />
          )}
          {game.progress !== null && (
            <List.Item.Detail.Metadata.Label
              title={`Progresso (${progressGoalLabels[game.progressGoal]})`}
              text={game.progressDone ? "Concluído ✓" : percent(game.progress)}
            />
          )}
          {ttbParts.length > 0 && (
            <List.Item.Detail.Metadata.Label title="Tempo para zerar" text={ttbParts.join(" · ")} />
          )}
          {game.achievements && (
            <List.Item.Detail.Metadata.Label
              title="Conquistas"
              text={`${game.achievements.unlocked}/${game.achievements.total}`}
            />
          )}
          {game.objectives && (
            <List.Item.Detail.Metadata.Label
              title="Objetivos"
              text={`${game.objectives.unlocked}/${game.objectives.total}`}
            />
          )}
          {game.completion && (
            <List.Item.Detail.Metadata.Label
              title="Zerado"
              text={[
                completionTypeLabels[game.completion.best],
                game.completion.lastCompletedOn && formatDate(game.completion.lastCompletedOn),
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          )}
          {game.rating !== null && <List.Item.Detail.Metadata.Label title="Nota" text={game.rating.toFixed(1)} />}
          {game.releaseYear && <List.Item.Detail.Metadata.Label title="Lançamento" text={String(game.releaseYear)} />}
        </List.Item.Detail.Metadata>
      }
    />
  );
}

const percent = (value: number) => `${Math.round(value * 100)}%`;
