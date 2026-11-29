import { RatingSettingsCard } from "@/features/rating/rating-settings-card";
import { LongSessionCard, StreakMinimumCard } from "./session-limit-cards";
import { useSettings } from "./use-settings";

/** Jogo: os limites de tempo lado a lado no PC; a nota das avaliações embaixo. */
export function GameplaySection() {
  const settings = useSettings();
  return (
    <>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <StreakMinimumCard settings={settings} />
        <LongSessionCard settings={settings} />
      </div>
      <div className="max-w-2xl">
        <RatingSettingsCard settings={settings} />
      </div>
    </>
  );
}
