import { GroupSettingsCard } from "@/features/group/group-settings-card";
import { useSettings } from "./use-settings";

/** Social: aparecer no grupo e o que os amigos veem. */
export function SocialSection() {
  const settings = useSettings();
  return (
    <div className="max-w-2xl">
      <GroupSettingsCard settings={settings} />
    </div>
  );
}
