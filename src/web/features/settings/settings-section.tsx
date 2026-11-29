import type { ReactNode } from "react";
import { type SettingsCategory, settingsCategoryInfo } from "./settings-categories";

/** O título e a explicação da categoria aberta, com os cards dela embaixo. */
export function SettingsSection({
  category,
  children,
}: {
  category: SettingsCategory;
  children: ReactNode;
}) {
  const { label, description } = settingsCategoryInfo[category];
  return (
    <section aria-labelledby="settings-section-title" className="flex flex-col gap-6">
      <div>
        <h2 id="settings-section-title" className="display-sm">
          {label}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
