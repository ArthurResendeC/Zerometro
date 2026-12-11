import { createFileRoute, Link } from "@tanstack/react-router";
import { themeCategoryLabels } from "@shared/themes";
import { ShopHeader } from "@/features/shop/shop-header";
import { ShopGrid, ShopShelf } from "@/features/shop/shop-shelf";
import { SoundPackCard } from "@/features/shop/sound-pack-card";
import { ThemeCard } from "@/features/shop/theme-card";
import { useShopCatalog } from "@/features/shop/use-shop-catalog";
import { shopQuery, themesQuery } from "@/lib/queries";

export const Route = createFileRoute("/(loja)/loja")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(shopQuery()),
      context.queryClient.ensureQueryData(themesQuery()),
    ]),
  component: ShopPage,
});

function ShopPage() {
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
        title="Meus temas"
        action={
          <Link to="/temas/novo" search={{ base: "cartucho" }} className="text-sm underline">
            Criar um tema
          </Link>
        }
        description={
          mine.length === 0 &&
          "Monte um tema com as cores que quiser a partir de um oficial que você tem, use e ponha à venda: cada venda rende moedas para você. Também dá para pedir ao Claude pelo MCP."
        }
      >
        {mine.length > 0 && <ShopGrid>{themeCards(mine)}</ShopGrid>}
      </ShopShelf>

      {fromGroup.length > 0 && (
        <ShopShelf title="Temas · Do grupo">
          <ShopGrid>{themeCards(fromGroup)}</ShopGrid>
        </ShopShelf>
      )}

      {themeGroups.map(({ category, items }) => (
        <ShopShelf key={category} title={`Temas · ${themeCategoryLabels[category]}`}>
          <ShopGrid>{themeCards(items)}</ShopGrid>
        </ShopShelf>
      ))}

      <ShopShelf
        title="Sons"
        description="Cada tema já vem com os sons dele. Avulsos, servem para misturar: o visual de um com os sons de outro."
      >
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
