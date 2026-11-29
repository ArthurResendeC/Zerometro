import { useCurrentSession } from "@/features/profile/queries";
import {
  DEFAULT_SETTINGS_CATEGORY,
  type SettingsCategory,
  settingsCategories,
  settingsCategoryInfo,
} from "./settings-categories";

/**
 * As categorias que a pessoa vê (Administração só para o admin) e a aberta: a pedida no endereço,
 * se ela puder ver, ou a primeira.
 */
export function useSettingsCategories(asked: SettingsCategory | undefined) {
  const isAdmin = useCurrentSession()?.role === "admin";
  const categories = settingsCategories.filter(
    (category) => isAdmin || !settingsCategoryInfo[category].adminOnly,
  );
  const current = asked && categories.includes(asked) ? asked : DEFAULT_SETTINGS_CATEGORY;
  return { categories, current };
}
