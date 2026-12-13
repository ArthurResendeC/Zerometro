import { AudioSettingsCard } from "@/features/audio/audio-settings-card";
import { AppearanceCard } from "@/features/theme/appearance-card";
import { ThemePreviewCard } from "@/features/theme/theme-preview-card";
import { LanguageCard } from "./language-card";
import { useSettings } from "./use-settings";

/**
 * Personalização: o idioma, e o tema e os sons lado a lado no PC; a prévia dos temas (só em dev)
 * embaixo.
 */
export function CustomizationSection() {
  const settings = useSettings();
  return (
    <>
      <div className="max-w-2xl">
        <LanguageCard settings={settings} />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <AppearanceCard settings={settings} />
        <AudioSettingsCard />
      </div>
      {process.env.NODE_ENV !== "production" && <ThemePreviewCard />}
    </>
  );
}
