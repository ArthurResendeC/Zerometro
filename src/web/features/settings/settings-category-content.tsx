import type { ComponentType } from "react";
import { AccountSection } from "./account-section";
import { AdminSection } from "./admin-section";
import { CustomizationSection } from "./customization-section";
import { GameplaySection } from "./gameplay-section";
import type { SettingsCategory } from "./settings-categories";
import { SettingsSection } from "./settings-section";
import { SocialSection } from "./social-section";
import { SyncSection } from "./sync-section";

const sections: Record<SettingsCategory, ComponentType> = {
  conta: AccountSection,
  social: SocialSection,
  personalizacao: CustomizationSection,
  jogo: GameplaySection,
  sincronizacao: SyncSection,
  admin: AdminSection,
};

/** Os cards da categoria aberta, com o título dela. */
export function SettingsCategoryContent({ category }: { category: SettingsCategory }) {
  const Section = sections[category];
  return (
    <SettingsSection category={category}>
      <Section />
    </SettingsSection>
  );
}
