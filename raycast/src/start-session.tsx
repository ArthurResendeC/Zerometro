import { Action, ActionPanel, Color, Icon, List } from "@raycast/api";
import { showFailureToast, useCachedPromise } from "@raycast/utils";
import { type GameStatus, type LibraryItem, gameStatusLabels } from "./api/types";
import { getTimer, listLibrary } from "./api/zerometro";
import { coverUrl, gameUrl } from "./lib/format";
import { startGame } from "./lib/start-game";
import { SyncSteamAction } from "./lib/sync-steam";

/** Seções na ordem em que aparecem; o resto (zerados, abandonados…) vai para "Outros". */
const SECTIONS: GameStatus[] = ["playing", "endless", "backlog", "paused"];

export default function Command() {
  const library = useCachedPromise(async () => (await listLibrary()).items, [], {
    onError: (error) => {
      showFailureToast(error, { title: "Não deu para carregar a biblioteca" });
    },
  });
  const timer = useCachedPromise(getTimer, []);
  const activeGameId = timer.data?.active?.gameId;

  const games = (library.data ?? []).filter((g) => g.status !== "archived");
  const byRecent = (a: LibraryItem, b: LibraryItem) => b.updatedAt.localeCompare(a.updatedAt);
  const sections = [
    ...SECTIONS.map((status) => ({
      title: gameStatusLabels[status],
      items: games.filter((g) => g.status === status).sort(byRecent),
    })),
    { title: "Outros", items: games.filter((g) => !SECTIONS.includes(g.status)).sort(byRecent) },
  ];

  return (
    <List isLoading={library.isLoading} searchBarPlaceholder="Qual jogo?">
      <List.EmptyView icon={Icon.GameController} title="Nenhum jogo na biblioteca" />
      {sections.map((section) => (
        <List.Section key={section.title} title={section.title} subtitle={String(section.items.length)}>
          {section.items.map((game) => (
            <List.Item
              key={game.gameId}
              title={game.name}
              icon={coverUrl(game.coverImageId) ?? Icon.GameController}
              keywords={game.platformPlayed ? [game.platformPlayed] : undefined}
              accessories={[
                ...(game.gameId === activeGameId
                  ? [{ tag: { value: "Rodando", color: Color.Green }, icon: Icon.Clock }]
                  : []),
                ...(game.platformPlayed ? [{ text: game.platformPlayed }] : []),
              ]}
              actions={
                <ActionPanel>
                  <Action title="Iniciar Jogatina" icon={Icon.Play} onAction={() => startGame(game)} />
                  <SyncSteamAction game={game} onSynced={library.revalidate} />
                  <Action.OpenInBrowser title="Abrir Página" url={gameUrl(game.igdbId)} />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ))}
    </List>
  );
}
