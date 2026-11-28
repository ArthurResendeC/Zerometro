import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { setSoundPack } from "@/features/audio/sounds";
import { settingsQuery, themesQuery } from "@/lib/queries";
import { activeSoundPack, toThemeRef, useTheme } from "@/lib/theme";

/**
 * Liga o tema e o pacote de sons aos ajustes da conta: quando os ajustes ou o catálogo chegam (ou
 * mudam em outro aparelho, ou o admin edita o tema), aplica. Uma prévia em andamento continua por
 * cima. Não renderiza nada.
 */
export function ThemeSync() {
  const { data: settings } = useQuery(settingsQuery());
  const { data: catalog } = useQuery(themesQuery());
  const setAccount = useTheme((state) => state.setAccount);
  const soundPack = useTheme(activeSoundPack);

  useEffect(() => {
    if (!settings || !catalog) return;
    const theme = catalog.find((t) => t.id === settings.themeId);
    if (theme) setAccount(toThemeRef(theme), settings.soundPackId);
  }, [settings, catalog, setAccount]);

  useEffect(() => {
    void setSoundPack(soundPack);
  }, [soundPack]);

  return null;
}
