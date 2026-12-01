import { RatingSettingsCard } from "@/features/rating/rating-settings-card";
import { LibrarySettingsCard } from "./library-settings-card";
import { LongSessionCard } from "./session-limit-cards";
import { useSettings } from "./use-settings";

/** Jogo: o aviso de sessão longa, a biblioteca e, embaixo, a nota das avaliações. */
export function GameplaySection() {
  const settings = useSettings();
  return (
    <div className="grid max-w-2xl gap-6">
      <LongSessionCard settings={settings} />
      <LibrarySettingsCard settings={settings} />
      <RatingSettingsCard settings={settings} />
    </div>
  );
}
