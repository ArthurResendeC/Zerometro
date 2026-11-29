import { SteamSettingsCard } from "@/features/steam/steam-settings-card";

/** Sincronização: a conta da Steam. */
export function SyncSection() {
  return (
    <div className="max-w-2xl">
      <SteamSettingsCard />
    </div>
  );
}
