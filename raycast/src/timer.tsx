import { Icon, LaunchType, MenuBarExtra, launchCommand, open, showHUD } from "@raycast/api";
import { showFailureToast, useCachedPromise } from "@raycast/utils";
import { getTimer, stopTimer } from "./api/zerometro";
import { elapsedMinutes, formatMinutes, gameUrl, stoppedMessage } from "./lib/format";

const MAX_TITLE = 22;

export default function Command() {
  // Guarda quando o estado chegou: o tempo decorrido conta a partir daí, mesmo vindo do cache.
  const { data, isLoading, error, revalidate } = useCachedPromise(async () => ({
    state: await getTimer(),
    fetchedAt: Date.now(),
  }));
  const active = data?.state.active ?? null;
  const elapsed = data && active ? formatMinutes(elapsedMinutes(data.state, data.fetchedAt)) : undefined;

  return (
    <MenuBarExtra
      icon={Icon.GameController}
      title={active ? `${truncate(active.gameName)} · ${elapsed}` : undefined}
      tooltip={active ? `${active.gameName}: ${elapsed}` : "Nenhum timer rodando"}
      isLoading={isLoading}
    >
      {error && <MenuBarExtra.Item title="Não deu para falar com o Zerômetro" icon={Icon.Warning} />}
      {active ? (
        <>
          <MenuBarExtra.Section title={`${active.gameName} · ${elapsed}`}>
            <MenuBarExtra.Item
              title="Parar Jogatina"
              icon={Icon.Stop}
              onAction={async () => {
                try {
                  const result = await stopTimer();
                  await showHUD(`■ ${stoppedMessage(result)}`);
                  revalidate();
                } catch (stopError) {
                  await showFailureToast(stopError, { title: "Não deu para parar o timer" });
                }
              }}
            />
            <MenuBarExtra.Item
              title="Abrir no Zerômetro"
              icon={Icon.Globe}
              onAction={() => open(gameUrl(active.igdbId))}
            />
          </MenuBarExtra.Section>
          <MenuBarExtra.Section>
            <MenuBarExtra.Item title="Trocar de Jogo…" icon={Icon.Switch} onAction={openStart} />
          </MenuBarExtra.Section>
        </>
      ) : (
        <MenuBarExtra.Section title="Nenhum timer rodando">
          <MenuBarExtra.Item title="Iniciar Jogatina…" icon={Icon.Play} onAction={openStart} />
        </MenuBarExtra.Section>
      )}
    </MenuBarExtra>
  );
}

function openStart() {
  return launchCommand({ name: "iniciar-jogatina", type: LaunchType.UserInitiated });
}

function truncate(name: string) {
  return name.length > MAX_TITLE ? `${name.slice(0, MAX_TITLE - 1).trimEnd()}…` : name;
}
