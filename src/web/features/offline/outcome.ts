import { toast } from "sonner";
import { isOffline } from "@/features/offline/actions";
import { i18n } from "@/lib/i18n";

/** Resultado de uma escrita que pode ter ido para a fila offline em vez do servidor. */
export type Outcome<T> = { queued: false; result: T } | { queued: true; offline: boolean };

export const queued = (): { queued: true; offline: boolean } => ({
  queued: true,
  offline: isOffline(),
});

/** Avisa que ficou guardado no aparelho (online com fila, quem avisa é a sincronização). */
export function toastQueued(outcome: { offline: boolean }, title: string) {
  if (outcome.offline) {
    toast.success(title, { description: i18n.t("queued.offline", { ns: "offline" }) });
  }
}
