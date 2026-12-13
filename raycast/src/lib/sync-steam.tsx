import { Action, Icon, Keyboard, Toast, showToast } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import type { SteamGameSync } from "../api/types";
import { syncSteamGame } from "../api/zerometro";
import { formatMinutes } from "./format";

interface Game {
  gameId: number;
  name: string;
  /** Do IGDB; `false` esconde a ação (o jogo não está na Steam). */
  onSteam?: boolean | null;
}

/**
 * "Sincronizar Com a Steam", igual ao botão ↻ das sessões no site: traz as horas e as conquistas
 * do jogo, e o tempo jogado desde a última vez vira sessões. `onSynced` atualiza a lista do comando.
 */
export function SyncSteamAction({ game, onSynced }: { game: Game; onSynced?: () => void }) {
  if (game.onSteam === false) return null;
  return (
    <Action
      title="Sincronizar Com a Steam"
      icon={Icon.ArrowClockwise}
      shortcut={Keyboard.Shortcut.Common.Refresh}
      onAction={() => syncGame(game, onSynced)}
    />
  );
}

async function syncGame(game: Game, onSynced?: () => void) {
  const toast = await showToast({ style: Toast.Style.Animated, title: `Sincronizando ${game.name} com a Steam…` });
  try {
    const { sync } = await syncSteamGame(game.gameId);
    const message = syncMessage(sync);
    toast.style = message.ok ? Toast.Style.Success : Toast.Style.Failure;
    toast.title = message.title;
    toast.message = message.description;
    onSynced?.();
  } catch (error) {
    await showFailureToast(error, { title: "Não deu para sincronizar com a Steam" });
  }
}

/** O mesmo texto do site (src/web/features/steam/sync-messages.ts), em versão curta. */
function syncMessage(sync: SteamGameSync): { ok: boolean; title: string; description?: string } {
  if (sync.error) return { ok: false, title: "Não deu para sincronizar com a Steam", description: sync.error };
  if (sync.appId === null) return { ok: false, title: "Esse jogo não está na Steam" };
  if (!sync.owned && sync.newUnlocks === 0) {
    return {
      ok: false,
      title: "Esse jogo não está na sua conta Steam",
      description: "Jogos emprestados (Compartilhamento Familiar) não aparecem na conta.",
    };
  }
  const unlocks =
    sync.newUnlocks === 0
      ? "nenhuma conquista nova"
      : sync.newUnlocks === 1
        ? "1 conquista nova"
        : `${sync.newUnlocks} conquistas novas`;
  const parts = [
    sync.sessionMinutes > 0 ? `+${formatMinutes(sync.sessionMinutes)} em sessões` : "nenhuma sessão nova",
    unlocks,
    sync.steamMinutes !== null && `${formatMinutes(sync.steamMinutes)} na Steam`,
  ];
  return { ok: true, title: `${sync.name} sincronizado`, description: parts.filter(Boolean).join(" · ") };
}
