import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { isSoundPackId, type ShopItem } from "@shared/items";
import { type ThemeSummary, themeCategories, themeCategoryLabels } from "@shared/themes";
import { CoinIcon, PlayIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAudioSettings } from "@/features/audio/audio-settings-store";
import { packSource, previewSound } from "@/features/audio/sounds";
import { PurchaseButton } from "@/features/shop/purchase-button";
import { themeStatusLabels } from "@/features/theme-editor/status";
import { formatCount } from "@/lib/format";
import { settingsQuery, shopQuery, themesQuery, useUpdateSettings } from "@/lib/queries";
import { toThemeRef, useTheme } from "@/lib/theme";

export const Route = createFileRoute("/loja")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(shopQuery()),
      context.queryClient.ensureQueryData(themesQuery()),
    ]),
  component: ShopPage,
});

function ShopPage() {
  const { data: shop } = useSuspenseQuery(shopQuery());
  const { data: catalog } = useSuspenseQuery(themesQuery());
  // Na vitrine: o que está à venda e o que o perfil já tem.
  const shown = catalog.filter((t) => t.price !== null || t.owned);
  const themeGroups = themeCategories
    .map((category) => ({ category, items: shown.filter((t) => t.category === category) }))
    .filter((group) => group.items.length > 0);
  const mine = catalog.filter((t) => t.mine);
  const fromGroup = shown.filter((t) => t.kind !== "official" && !t.mine);
  const baseNames = new Map(catalog.map((t) => [t.id, t]));
  const packItems = shop.items.filter((i) => i.kind === "sound_pack");

  return (
    // gap, não space-y: a margem da moldura do Card anularia a do space-y.
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div className="mr-auto">
          <h1 className="display-lg">Loja</h1>
          <p className="mt-2 text-muted-foreground">
            Temas e sons para o seu Zerômetro, com as moedas que você ganha jogando.
          </p>
        </div>
        <Link
          to="/carteira"
          className="flex items-center gap-2 p-1 hover:bg-accent"
          title="Ver a carteira"
        >
          <CoinIcon className="size-6 text-coin" />
          <span className="display-md tabular-nums">{formatCount(shop.balance)}</span>
        </Link>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="mr-auto display-xs text-muted-foreground">Meus temas</h2>
          <Link to="/temas/novo" search={{ base: "cartucho" }} className="text-sm underline">
            Criar um tema
          </Link>
        </div>
        {mine.length === 0 ? (
          <p className="-mt-1 text-sm text-muted-foreground">
            Monte um tema com as cores que quiser a partir de um oficial que você tem, use e ponha à
            venda: cada venda rende moedas para você. Também dá para pedir ao Claude pelo MCP.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {mine.map((theme) => (
              <li key={theme.id} className="min-w-0">
                <ThemeCard theme={theme} balance={shop.balance} bases={baseNames} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {fromGroup.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="display-xs text-muted-foreground">Temas · Do grupo</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {fromGroup.map((theme) => (
              <li key={theme.id} className="min-w-0">
                <ThemeCard theme={theme} balance={shop.balance} bases={baseNames} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {themeGroups.map(({ category, items }) => (
        <section key={category} className="flex flex-col gap-3">
          <h2 className="display-xs text-muted-foreground">
            Temas · {themeCategoryLabels[category]}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {items.map((theme) => (
              <li key={theme.id} className="min-w-0">
                <ThemeCard theme={theme} balance={shop.balance} bases={baseNames} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="flex flex-col gap-3">
        <h2 className="display-xs text-muted-foreground">Sons</h2>
        <p className="-mt-1 text-sm text-muted-foreground">
          Cada tema já vem com os sons dele. Avulsos, servem para misturar: o visual de um com os
          sons de outro.
        </p>
        <ul className="grid gap-4 sm:grid-cols-3">
          {packItems.map((item) => (
            <li key={item.id} className="min-w-0">
              <SoundPackCard item={item} balance={shop.balance} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ThemeCard({
  theme,
  balance,
  bases,
}: {
  theme: ThemeSummary;
  balance: number;
  bases: Map<string, ThemeSummary>;
}) {
  const { data: settings } = useQuery(settingsQuery());
  const { activeId, preview, startPreview, endPreview } = useTheme();
  const applyTheme = useUpdateSettings();
  const inUse = settings?.themeId === theme.id;
  const base = bases.get(theme.baseId);
  // Um tema do grupo só serve para quem tem a base (a forma e os efeitos vêm dela).
  const needsBase = theme.kind !== "official" && !theme.owned && base && !base.owned;
  const item: ShopItem = {
    kind: "theme",
    id: theme.id,
    name: theme.name,
    description: theme.description,
    price: theme.price,
    owned: theme.owned,
  };

  return (
    <Card className="h-full">
      <Swatch colors={theme.swatch} />
      <div className="space-y-1">
        <h3 className="display-sm">{theme.name}</h3>
        {theme.kind !== "official" && (
          <p className="text-sm">
            {theme.creator ? `por @${theme.creator.handle}` : "da casa"}
            {base && <span className="text-muted-foreground"> · base {base.name}</span>}
            {theme.customSounds && <span className="text-muted-foreground"> · sons próprios</span>}
            {theme.mine && (
              <span className="text-muted-foreground"> · {themeStatusLabels[theme.status]}</span>
            )}
          </p>
        )}
        <p className="text-sm text-muted-foreground">{theme.description}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center">
        {theme.owned ? (
          inUse && !preview ? (
            <span className="display-xs px-1 py-2 text-muted-foreground">Em uso</span>
          ) : (
            <Button
              size="sm"
              disabled={applyTheme.isPending}
              onClick={() =>
                applyTheme.mutate({ themeId: theme.id }, { onSuccess: () => endPreview() })
              }
            >
              Usar
            </Button>
          )
        ) : (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={activeId === theme.id}
              onClick={() => startPreview(toThemeRef(theme))}
            >
              {activeId === theme.id ? "Experimentando" : "Experimentar"}
            </Button>
            {needsBase ? (
              <span className="px-1 py-2 text-sm text-muted-foreground">
                Requer o tema {base.name}
              </span>
            ) : (
              theme.price !== null && (
                <PurchaseButton item={{ ...item, price: theme.price }} balance={balance} />
              )
            )}
          </>
        )}
        {theme.mine ? (
          <Link
            to="/temas/$id"
            params={{ id: theme.id }}
            className={buttonVariants({ size: "sm", variant: "outline" })}
          >
            {theme.status === "draft" ? "Editar" : "Abrir"}
          </Link>
        ) : (
          theme.kind === "official" &&
          theme.owned && (
            <Link
              to="/temas/novo"
              search={{ base: theme.id }}
              className={buttonVariants({ size: "sm", variant: "ghost" })}
            >
              Personalizar
            </Link>
          )
        )}
      </div>
    </Card>
  );
}

function SoundPackCard({ item, balance }: { item: ShopItem; balance: number }) {
  const volume = useAudioSettings((state) => state.volume);
  if (!isSoundPackId(item.id)) return null;
  const pack = item.id;

  return (
    <Card className="h-full">
      <div className="space-y-1">
        <h3 className="display-xs">{item.name}</h3>
        <p className="text-sm text-muted-foreground">{item.description}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center">
        <Button
          size="sm"
          variant="outline"
          aria-label={`Ouvir ${item.name}`}
          // Ouvir é pedido explícito: toca mesmo com os efeitos desligados (num volume audível).
          onClick={() =>
            void previewSound(packSource(pack), "game-finished", Math.max(volume, 0.4))
          }
        >
          <PlayIcon /> Ouvir
        </Button>
        {item.owned ? (
          <span className="display-xs px-1 py-2 text-muted-foreground">Seu</span>
        ) : (
          item.price !== null && (
            <PurchaseButton item={{ ...item, price: item.price }} balance={balance} />
          )
        )}
      </div>
    </Card>
  );
}

/** Amostra do tema: fundo, superfície e destaque, em faixas. */
function Swatch({ colors }: { colors: readonly [string, string, string] }) {
  const [bg, surface, accent] = colors;
  return (
    <div
      aria-hidden
      className="flex h-16 items-end gap-2 p-3 frame-ring"
      style={{ backgroundColor: bg }}
    >
      <span className="h-6 w-16" style={{ backgroundColor: surface }} />
      <span className="h-10 w-10" style={{ backgroundColor: accent }} />
      <span className="h-4 flex-1" style={{ backgroundColor: surface, opacity: 0.5 }} />
    </div>
  );
}
