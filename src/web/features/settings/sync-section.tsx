import { PsnSettingsCard } from "@/features/psn/psn-settings-card";
import { SteamSettingsCard } from "@/features/steam/steam-settings-card";

/** Sincronização: as contas da Steam e da PlayStation. */
export function SyncSection() {
  return (
    <div className="grid max-w-2xl gap-6">
      <SteamSettingsCard />
      <PsnSettingsCard />
    </div>
  );
}
