import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Icon,
  List,
  PopToRootType,
  Toast,
  confirmAlert,
  showHUD,
  showToast,
} from "@raycast/api";
import { showFailureToast, useCachedPromise } from "@raycast/utils";
import { ApiError } from "./api/client";
import { type GameStatus, type LibraryItem, gameStatusLabels } from "./api/types";
import { getTimer, listLibrary, startTimer } from "./api/zerometro";
import { coverUrl, gameUrl } from "./lib/format";
import { refreshMenuBar } from "./lib/menu-bar";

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
                  <Action title="Iniciar Jogatina" icon={Icon.Play} onAction={() => start(game)} />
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

async function start(game: LibraryItem) {
  const toast = await showToast({ style: Toast.Style.Animated, title: `Ligando o timer de ${game.name}…` });
  try {
    const result = await startOrReplace(game);
    if (!result) {
      await toast.hide();
      return;
    }
    await refreshMenuBar();
    const message = result.alreadyRunning ? `${game.name} já estava rodando` : `▶︎ ${game.name}`;
    await showHUD(message, { popToRootType: PopToRootType.Immediate });
  } catch (error) {
    await showFailureToast(error, { title: "Não deu para ligar o timer" });
  }
}

/** Liga o timer; se outro jogo estiver rodando, pergunta antes de trocar (undefined = desistiu). */
async function startOrReplace(game: LibraryItem) {
  try {
    return await startTimer(game.gameId);
  } catch (error) {
    if (!(error instanceof ApiError && error.code === "timer_active")) throw error;
    const confirmed = await confirmAlert({
      title: "Já tem um timer rodando",
      message: `${error.message}\n\nEncerrar a sessão atual e começar ${game.name}?`,
      icon: Icon.Clock,
      primaryAction: { title: "Trocar de Jogo", style: Alert.ActionStyle.Default },
      dismissAction: { title: "Cancelar" },
    });
    return confirmed ? startTimer(game.gameId, true) : undefined;
  }
}
