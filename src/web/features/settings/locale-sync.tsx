import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { settingsQuery } from "@/features/settings/queries";
import { browserLocale, setLocale } from "@/lib/i18n";

/**
 * Liga o idioma do site ao dos ajustes da conta (sem escolha, o do navegador): quando os ajustes
 * chegam ou mudam em outro aparelho, aplica. Não renderiza nada.
 */
export function LocaleSync() {
  const { data: settings } = useQuery(settingsQuery());
  const locale = settings ? (settings.locale ?? browserLocale()) : undefined;

  useEffect(() => {
    if (locale) void setLocale(locale);
  }, [locale]);

  return null;
}
