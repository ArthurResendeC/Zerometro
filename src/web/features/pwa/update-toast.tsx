import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PixelFlame } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { BUILD_ID } from "@shared/build-id";

const TOAST_ID = "app-update";
/** Enquanto a aba fica aberta, pergunta ao servidor a cada intervalo se já há versão nova. */
const CHECK_INTERVAL_MS = 5 * 60_000;

/** Id da build que o servidor está servindo agora, ou null se não deu para saber (sem rede, erro). */
async function fetchServerBuild(): Promise<string | null> {
  try {
    const response = await fetch("/api/version", { cache: "no-store" });
    if (!response.ok) return null;
    const body = (await response.json()) as { build?: unknown };
    return typeof body.build === "string" ? body.build : null;
  } catch {
    return null;
  }
}

function UpdateToastContent({ onLater }: { onLater: () => void }) {
  const { t } = useTranslation("pwa");
  return (
    <div className="flex gap-3">
      <PixelFlame className="mt-1 h-10 w-8" />
      <div className="min-w-0 flex-1">
        {/* Herda a fonte pixel do título dos toasts (classNames.title do Toaster). */}
        <p className="pt-1">{t("update.title")}</p>
        <p className="mt-1.5 font-sans text-sm leading-5 text-muted-foreground">
          {t("update.description")}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => window.location.reload()}>
            {t("update.button")}
          </Button>
          <Button size="sm" variant="ghost" onClick={onLater}>
            {t("update.later")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Avisa quando o servidor está com uma versão nova do app e a aba ainda roda a antiga (ou o service
 * worker entregou a guardada). Confere ao abrir, ao voltar para a aba, ao voltar a ficar online e
 * a cada 5 minutos. "Agora não" fecha, e o aviso volta na próxima checagem.
 * Em dev não faz nada (o BUILD_ID é "dev").
 */
export function AppUpdateToast() {
  useEffect(() => {
    if (BUILD_ID === "dev") return;

    let shown = false;
    let checking = false;

    const onLater = () => {
      toast.dismiss(TOAST_ID);
      shown = false;
    };

    const check = async () => {
      if (shown || checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const serverBuild = await fetchServerBuild();
        if (!serverBuild || serverBuild === BUILD_ID || shown) return;
        shown = true;
        toast.custom(() => <UpdateToastContent onLater={onLater} />, {
          id: TOAST_ID,
          duration: Infinity,
          position: "bottom-center",
          dismissible: false,
        });
      } finally {
        checking = false;
      }
    };

    void check();
    const interval = window.setInterval(() => void check(), CHECK_INTERVAL_MS);
    const onVisible = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
      toast.dismiss(TOAST_ID);
    };
  }, []);

  return null;
}
