import { Action, ActionPanel, Color, Icon, Keyboard, List, Toast, open, showToast } from "@raycast/api";
import { showFailureToast, useCachedPromise } from "@raycast/utils";
import { useState } from "react";
import { type GameStatus, type IgdbGameSummary, type LibraryItem, gameStatusLabels } from "./api/types";
import { addToLibrary, listLibrary, searchIgdb } from "./api/zerometro";
import { coverUrl, gameUrl } from "./lib/format";
import { startGame } from "./lib/start-game";

/** A busca do IGDB pede pelo menos 2 letras. */
const MIN_QUERY = 2;
/** Os status do submenu "Adicionar Como…" (Arquivado não faz sentido para um jogo novo). */
const ADD_STATUSES: GameStatus[] = ["backlog", "playing", "wishlist", "endless", "finished", "paused", "dropped"];

export default function Command() {
  const [query, setQuery] = useState("");
  const search = query.trim();
  const results = useCachedPromise(async (q: string) => (await searchIgdb(q)).results, [search], {
    execute: search.length >= MIN_QUERY,
    keepPreviousData: true,
    onError: (error) => {
      showFailureToast(error, { title: "Não deu para buscar no IGDB" });
    },
  });
  // A biblioteca, para marcar o que já está lá (e não oferecer "Adicionar" de novo).
  const library = useCachedPromise(async () => (await listLibrary()).items, []);
  const owned = new Map((library.data ?? []).map((item) => [item.igdbId, item]));

  async function add(game: IgdbGameSummary, status: GameStatus, then?: "start") {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Adicionando ${game.name}…` });
    try {
      const { item } = await addToLibrary(game.igdbId, status);
      await library.mutate(undefined, {
        optimisticUpdate: (items) => [...(items ?? []), item],
        shouldRevalidateAfter: false,
      });
      if (then === "start") {
        await toast.hide();
        await startGame(item);
        return;
      }
      toast.style = Toast.Style.Success;
      toast.title = `${item.name} em ${gameStatusLabels[item.status]}`;
      toast.primaryAction = { title: "Abrir Página", onAction: () => open(gameUrl(item.igdbId)) };
    } catch (error) {
      await showFailureToast(error, { title: "Não deu para adicionar" });
    }
  }

  const showResults = search.length >= MIN_QUERY;
  return (
    <List
      isLoading={(showResults && results.isLoading) || library.isLoading}
      onSearchTextChange={setQuery}
      throttle
      searchBarPlaceholder="Nome do jogo no IGDB"
    >
      {showResults ? (
        <List.EmptyView icon={Icon.MagnifyingGlass} title="Nada encontrado no IGDB" />
      ) : (
        <List.EmptyView icon={Icon.GameController} title="Digite o nome do jogo" />
      )}
      {showResults &&
        (results.data ?? []).map((game) => {
          const mine = owned.get(game.igdbId);
          return (
            <List.Item
              key={game.igdbId}
              title={game.name}
              subtitle={game.releaseYear ? String(game.releaseYear) : undefined}
              icon={coverUrl(game.coverImageId) ?? Icon.GameController}
              accessories={accessories(game, mine)}
              actions={mine ? <OwnedActions item={mine} /> : <AddActions game={game} add={add} />}
            />
          );
        })}
    </List>
  );
}

function AddActions({
  game,
  add,
}: {
  game: IgdbGameSummary;
  add: (game: IgdbGameSummary, status: GameStatus, then?: "start") => Promise<void>;
}) {
  return (
    <ActionPanel>
      <Action title="Adicionar (Próximos)" icon={Icon.Plus} onAction={() => add(game, "backlog")} />
      <Action
        title="Começar Agora"
        icon={Icon.Play}
        shortcut={{ macOS: { modifiers: ["cmd"], key: "return" }, Windows: { modifiers: ["ctrl"], key: "return" } }}
        onAction={() => add(game, "playing", "start")}
      />
      <ActionPanel.Submenu title="Adicionar Como…" icon={Icon.List} shortcut={Keyboard.Shortcut.Common.Save}>
        {ADD_STATUSES.map((status) => (
          <Action key={status} title={gameStatusLabels[status]} onAction={() => add(game, status)} />
        ))}
      </ActionPanel.Submenu>
      <Action.OpenInBrowser title="Ver Página" url={gameUrl(game.igdbId)} />
    </ActionPanel>
  );
}

function OwnedActions({ item }: { item: LibraryItem }) {
  return (
    <ActionPanel>
      <Action.OpenInBrowser title="Abrir Página" url={gameUrl(item.igdbId)} />
      <Action title="Iniciar Jogatina" icon={Icon.Play} onAction={() => startGame(item)} />
    </ActionPanel>
  );
}

function accessories(game: IgdbGameSummary, mine: LibraryItem | undefined): List.Item.Accessory[] {
  const list: List.Item.Accessory[] = [];
  if (game.gameType && game.gameType !== "Jogo") list.push({ tag: game.gameType, tooltip: "Tipo no IGDB" });
  if (game.platforms.length > 0) {
    const shown = game.platforms.slice(0, 3).join(", ");
    list.push({
      text: game.platforms.length > 3 ? `${shown} +${game.platforms.length - 3}` : shown,
      tooltip: game.platforms.join(", "),
    });
  }
  if (mine) {
    list.push({
      tag: { value: gameStatusLabels[mine.status], color: Color.Green },
      icon: Icon.CheckCircle,
      tooltip: "Já está na biblioteca",
    });
  }
  return list;
}
