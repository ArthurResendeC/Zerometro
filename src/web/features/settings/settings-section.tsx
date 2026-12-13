import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { SettingsCategory } from "./settings-categories";

/** O título e a explicação da categoria aberta, com os cards dela embaixo. */
export function SettingsSection({
  category,
  children,
}: {
  category: SettingsCategory;
  children: ReactNode;
}) {
  const { t } = useTranslation("settings");
  return (
    <section aria-labelledby="settings-section-title" className="flex flex-col gap-6">
      <div>
        <h2 id="settings-section-title" className="display-sm">
          {t(`category.${category}`)}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(`category.${category}.description`)}
        </p>
      </div>
      {children}
    </section>
  );
}
