import { AudioSettingsCard } from "@/features/audio/audio-settings-card";
import { RatingSettingsCard } from "@/features/rating/rating-settings-card";
import { AppearanceCard } from "@/features/theme/appearance-card";
import { ThemePreviewCard } from "@/features/theme/theme-preview-card";
import { LongSessionCard, StreakMinimumCard } from "./session-limit-cards";
import { useSettings } from "./use-settings";

/** Coluna das preferências: ofensiva, timer, notas, aparência e sons. */
export function PreferenceSettings() {
  const settings = useSettings();

  return (
    <div className="flex flex-col gap-6">
      <StreakMinimumCard settings={settings} />
      <LongSessionCard settings={settings} />
      <RatingSettingsCard settings={settings} />
      <AppearanceCard settings={settings} />
      <AudioSettingsCard />
      {process.env.NODE_ENV !== "production" && <ThemePreviewCard />}
    </div>
  );
}
