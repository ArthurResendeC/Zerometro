import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SETTINGS_CATEGORY,
  type SettingsCategory,
  settingsCategoryInfo,
} from "./settings-categories";

interface SettingsNavProps {
  categories: readonly SettingsCategory[];
  current: SettingsCategory;
  className?: string;
}

/** O menu das categorias: em grade no celular, em lista ao lado do conteúdo no PC. */
export function SettingsNav({ categories, current, className }: SettingsNavProps) {
  const { t } = useTranslation("settings");
  return (
    <nav aria-label={t("navLabel")} className={className}>
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
        {categories.map((category) => {
          const { Icon } = settingsCategoryInfo[category];
          return (
            <li key={category}>
              <Link
                to="/settings"
                search={{ section: category === DEFAULT_SETTINGS_CATEGORY ? undefined : category }}
                replace
                // Sem o exact, o Link acha que a Conta ({}) está aberta em qualquer ?section=.
                activeOptions={{ exact: true }}
                aria-current={category === current ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 py-2 pr-2 display-xs text-muted-foreground",
                  "hover:bg-accent hover:text-foreground",
                  "aria-[current=page]:bg-accent aria-[current=page]:text-foreground",
                  // No PC, o ▶ piscando do menu também marca a aberta; no celular, falta espaço.
                  "menu-cursor max-lg:pl-2 max-lg:before:hidden",
                )}
              >
                <Icon />
                {t(`category.${category}`)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
