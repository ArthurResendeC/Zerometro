import { useTranslation } from "react-i18next";
import { useOnline } from "./use-online";

/** Faixa sob o cabeçalho enquanto não há conexão: explica de onde vêm os dados e as escritas. */
export function OfflineBanner() {
  const { t } = useTranslation("offline");
  const online = useOnline();
  if (online) return null;
  return (
    <output className="block border-t-(length:--rule) border-dashed border-muted bg-card">
      <p className="mx-auto max-w-6xl px-4 py-1.5 text-sm leading-5 text-muted-foreground">
        <span className="mr-2 display-xs text-foreground">{t("banner.label")}</span>
        {t("banner.text")}
      </p>
    </output>
  );
}
