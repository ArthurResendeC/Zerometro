import { useSuspenseQuery } from "@tanstack/react-query";
import { themeCategories } from "@shared/themes";
import { shopQuery } from "@/features/shop/queries";
import { themesQuery } from "@/features/theme/queries";

/** A vitrine da loja já separada em prateleiras (a rota carregou as duas queries no loader). */
export function useShopCatalog() {
  const { data: shop } = useSuspenseQuery(shopQuery());
  const { data: catalog } = useSuspenseQuery(themesQuery());
  // Na vitrine: o que está à venda e o que o perfil já tem.
  const shown = catalog.filter((t) => t.price !== null || t.owned);

  return {
    balance: shop.balance,
    mine: catalog.filter((t) => t.mine),
    fromGroup: shown.filter((t) => t.kind !== "official" && !t.mine),
    themeGroups: themeCategories
      .map((category) => ({ category, items: shown.filter((t) => t.category === category) }))
      .filter((group) => group.items.length > 0),
    /** Todos os temas por id, para achar a base de um tema do grupo. */
    themesById: new Map(catalog.map((t) => [t.id, t])),
    soundPacks: shop.items.filter((i) => i.kind === "sound_pack"),
  };
}
