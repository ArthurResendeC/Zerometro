import { Link } from "@tanstack/react-router";
import type { ThemeSummary } from "@shared/themes";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { themeStatusLabels } from "@/features/theme-editor/status";
import { PurchaseButton } from "./purchase-button";
import { ThemeSwatch } from "./theme-swatch";
import { useThemeCard } from "./use-theme-card";

interface ThemeCardProps {
  theme: ThemeSummary;
  balance: number;
  themesById: Map<string, ThemeSummary>;
}

/** Um tema na vitrine: amostra, quem fez e usar, experimentar, comprar ou editar. */
export function ThemeCard({ theme, balance, themesById }: ThemeCardProps) {
  const card = useThemeCard(theme, themesById);

  return (
    <Card className="h-full p-3">
      <ThemeSwatch colors={theme.swatch} />
      <div className="space-y-1">
        <h3 className="display-sm">{theme.name}</h3>
        {theme.kind !== "official" && (
          <p className="text-sm">
            {theme.creator ? `por @${theme.creator.handle}` : "da casa"}
            {card.base && <span className="text-muted-foreground"> · base {card.base.name}</span>}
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
          card.inUse ? (
            <span className="display-xs px-1 py-2 text-muted-foreground">Em uso</span>
          ) : (
            <Button size="sm" disabled={card.applying} onClick={card.apply}>
              Usar
            </Button>
          )
        ) : (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={card.previewing}
              onClick={card.startPreview}
            >
              {card.previewing ? "Experimentando" : "Experimentar"}
            </Button>
            {card.needsBase ? (
              <span className="px-1 py-2 text-sm text-muted-foreground">
                Requer o tema {card.needsBase.name}
              </span>
            ) : (
              theme.price !== null && (
                <PurchaseButton item={{ ...card.item, price: theme.price }} balance={balance} />
              )
            )}
          </>
        )}
        {theme.mine ? (
          <Link
            to="/themes/$id"
            params={{ id: theme.id }}
            className={buttonVariants({ size: "sm", variant: "outline" })}
          >
            {theme.status === "draft" ? "Editar" : "Abrir"}
          </Link>
        ) : (
          theme.kind === "official" &&
          theme.owned && (
            <Link
              to="/themes/new"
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
