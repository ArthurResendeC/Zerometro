import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { loadCustomSounds } from "@/features/audio/custom-sounds";
import { setCustomSoundsEnabled, setSoundSource } from "@/features/audio/sounds";
import { settingsQuery } from "@/features/settings/queries";
import { themesQuery } from "@/features/theme/queries";
import { setFluidMotion } from "@/lib/motion";
import { activeSoundSource, toThemeRef, useTheme } from "@/lib/theme";

/**
 * Liga o tema e o pacote de sons aos ajustes da conta: quando os ajustes ou o catálogo chegam (ou
 * mudam em outro aparelho, ou o admin edita o tema), aplica. Uma prévia em andamento continua por
 * cima. Não renderiza nada.
 */
export function ThemeSync() {
  const { data: settings } = useQuery(settingsQuery());
  const { data: catalog } = useQuery(themesQuery());
  const setAccount = useTheme((state) => state.setAccount);
  const sounds = useTheme(activeSoundSource);
  const previewing = useTheme((state) => state.preview !== null);

  useEffect(() => {
    if (!settings || !catalog) return;
    const theme = catalog.find((t) => t.id === settings.themeId);
    if (theme) setAccount(toThemeRef(theme), settings.soundPackId);
  }, [settings, catalog, setAccount]);

  useEffect(() => {
    void setSoundSource(sounds);
  }, [sounds]);

  useEffect(() => {
    void loadCustomSounds();
  }, []);
  useEffect(() => {
    setCustomSoundsEnabled(!previewing);
  }, [previewing]);

  const fluidMotion = settings?.fluidMotion;
  useEffect(() => {
    if (fluidMotion !== undefined) setFluidMotion(fluidMotion);
  }, [fluidMotion]);

  return null;
}
