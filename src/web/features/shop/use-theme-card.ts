import { useQuery } from "@tanstack/react-query";
import type { ShopItem } from "@shared/items";
import type { ThemeSummary } from "@shared/themes";
import { settingsQuery, useUpdateSettings } from "@/features/settings/queries";
import { toThemeRef, useTheme } from "@/lib/theme";
import { themeName, themeDescription } from "@/lib/labels";

/** O estado de um tema na vitrine (em uso, experimentando, falta a base) e as ações dele. */
export function useThemeCard(theme: ThemeSummary, themesById: Map<string, ThemeSummary>) {
  const { data: settings } = useQuery(settingsQuery());
  const { activeId, preview, startPreview, endPreview } = useTheme();
  const applyTheme = useUpdateSettings();
  const base = themesById.get(theme.baseId);
  const item: ShopItem = {
    kind: "theme",
    id: theme.id,
    name: themeName(theme),
    description: themeDescription(theme),
    price: theme.price,
    owned: theme.owned,
  };

  return {
    base,
    item,
    inUse: settings?.themeId === theme.id && !preview,
    previewing: activeId === theme.id,
    // Um tema do grupo só serve para quem tem a base (a forma e os efeitos vêm dela).
    needsBase: theme.kind !== "official" && !theme.owned && base && !base.owned ? base : null,
    applying: applyTheme.isPending,
    apply: () => applyTheme.mutate({ themeId: theme.id }, { onSuccess: () => endPreview() }),
    startPreview: () => startPreview(toThemeRef(theme)),
  };
}
