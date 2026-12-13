import { showHUD } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { getTimer, stopTimer } from "./api/zerometro";
import { stoppedMessage } from "./lib/format";
import { refreshMenuBar } from "./lib/menu-bar";

export default async function Command() {
  try {
    const { active } = await getTimer();
    if (!active) {
      await showHUD("Nenhum timer rodando");
      return;
    }
    const result = await stopTimer();
    await refreshMenuBar();
    await showHUD(`■ ${stoppedMessage(result)}`);
  } catch (error) {
    await showFailureToast(error, { title: "Não deu para parar o timer" });
  }
}
