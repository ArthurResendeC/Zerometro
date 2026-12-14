import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { ThemeSummary } from "@shared/themes";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PurchaseButton } from "./purchase-button";
import { ThemeSwatch } from "./theme-swatch";
import { useThemeCard } from "./use-theme-card";
import { themeName, themeDescription } from "@/lib/labels";

interface ThemeCardProps {
  theme: ThemeSummary;
  balance: number;
  themesById: Map<string, ThemeSummary>;
}

/** Um tema na vitrine: amostra, quem fez e usar, experimentar, comprar ou editar. */
export function ThemeCard({ theme, balance, themesById }: ThemeCardProps) {
  const { t } = useTranslation("library");
  const card = useThemeCard(theme, themesById);

  return (
    <Card className="h-full p-3">
      <ThemeSwatch colors={theme.swatch} />
      <div className="space-y-1">
        <h3 className="display-sm">{themeName(theme)}</h3>
        {theme.kind !== "official" && (
          <p className="text-sm">
            {theme.creator ? t("sp.byHandle", { handle: theme.creator.handle }) : t("sp.houseMade")}
            {card.base && (
              <span className="text-muted-foreground">
                {t("sp.base", { name: card.base.name })}
              </span>
            )}
            {theme.customSounds && (
              <span className="text-muted-foreground">{t("sp.ownSounds")}</span>
            )}
            {theme.mine && (
              <span className="text-muted-foreground"> · {t(`sp.status.${theme.status}`)}</span>
            )}
          </p>
        )}
        <p className="text-sm text-muted-foreground">{themeDescription(theme)}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center">
        {theme.owned ? (
          card.inUse ? (
            <span className="display-xs px-1 py-2 text-muted-foreground">{t("sp.inUse")}</span>
          ) : (
            <Button size="sm" disabled={card.applying} onClick={card.apply}>
              {t("sp.use")}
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
              {card.previewing ? t("sp.previewing") : t("sp.preview")}
            </Button>
            {card.needsBase ? (
              <span className="px-1 py-2 text-sm text-muted-foreground">
                {t("sp.requires", { name: card.needsBase.name })}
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
            {theme.status === "draft" ? t("sp.edit") : t("sp.open")}
          </Link>
        ) : (
          theme.kind === "official" &&
          theme.owned && (
            <Link
              to="/themes/new"
              search={{ base: theme.id }}
              className={buttonVariants({ size: "sm", variant: "ghost" })}
            >
              {t("sp.customize")}
            </Link>
          )
        )}
      </div>
    </Card>
  );
}
