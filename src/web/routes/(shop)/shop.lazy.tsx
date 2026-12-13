import { createLazyFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { ThemeCategory } from "@shared/themes";
import { ShopHeader } from "@/features/shop/shop-header";
import { ShopGrid, ShopShelf } from "@/features/shop/shop-shelf";
import { SoundPackCard } from "@/features/shop/sound-pack-card";
import { ThemeCard } from "@/features/shop/theme-card";
import { useShopCatalog } from "@/features/shop/use-shop-catalog";

export const Route = createLazyFileRoute("/(shop)/shop")({ component: ShopPage });

/** O nome de cada categoria de tema (chaves fixas, para o tipo de `t`). */
const CATEGORY_KEYS = {
  retro: "sp.cat.retro",
  modern: "sp.cat.modern",
  iconic: "sp.cat.iconic",
  exclusive: "sp.cat.exclusive",
} as const satisfies Record<ThemeCategory, string>;

function ShopPage() {
  const { t } = useTranslation("library");
  const { balance, mine, fromGroup, themeGroups, themesById, soundPacks } = useShopCatalog();
  const themeCards = (themes: typeof mine) =>
    themes.map((theme) => (
      <li key={theme.id}>
        <ThemeCard theme={theme} balance={balance} themesById={themesById} />
      </li>
    ));

  return (
    // gap, não space-y: a margem da moldura do Card anularia a do space-y.
    <div className="flex flex-col gap-6">
      <ShopHeader balance={balance} />

      <ShopShelf
        title={t("sp.mine")}
        action={
          <Link to="/themes/new" search={{ base: "cartucho" }} className="text-sm underline">
            {t("sp.create")}
          </Link>
        }
        description={mine.length === 0 && t("sp.mineHelp")}
      >
        {mine.length > 0 && <ShopGrid>{themeCards(mine)}</ShopGrid>}
      </ShopShelf>

      {fromGroup.length > 0 && (
        <ShopShelf title={t("sp.fromGroup")}>
          <ShopGrid>{themeCards(fromGroup)}</ShopGrid>
        </ShopShelf>
      )}

      {themeGroups.map(({ category, items }) => (
        <ShopShelf
          key={category}
          title={t("sp.themesCat", { category: t(CATEGORY_KEYS[category]) })}
        >
          <ShopGrid>{themeCards(items)}</ShopGrid>
        </ShopShelf>
      ))}

      <ShopShelf title={t("sp.sounds")} description={t("sp.soundsHelp")}>
        <ShopGrid>
          {soundPacks.map((item) => (
            <li key={item.id}>
              <SoundPackCard item={item} balance={balance} />
            </li>
          ))}
        </ShopGrid>
      </ShopShelf>
    </div>
  );
}
