import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { todayIn } from "@shared/dates";
import { latestRecapYear } from "@shared/year-recap";
import { CloseIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dismissBanner, dismissedYear, inBannerSeason } from "./banner-season";
import { yearAwardsQuery } from "./queries";

// O convite para a retrospectiva na tela inicial: só na virada do ano (banner-season.ts) e até a
// pessoa ocultar. Com o jogo do ano já eleito, mostra qual foi. Depois, ela segue em Estatísticas.

export function YearRecapBanner() {
  const { t } = useTranslation("yearRecap");
  const today = todayIn();
  const year = latestRecapYear(today);
  const [dismissed, setDismissed] = useState(dismissedYear);
  const visible = inBannerSeason(today) && dismissed !== year;
  const { data: awards } = useQuery({ ...yearAwardsQuery(), enabled: visible });
  if (!visible) return null;
  const award = awards?.find((a) => a.year === year);

  // O m-1 do Card anularia a margem do space-y de quem o usa: a div leva a margem.
  return (
    <div>
      {/* data-highlight: a cor deste card é dele, e os temas que redesenham os cards o pulam. */}
      <Card
        data-highlight
        data-testid="year-recap-banner"
        className="flex-row flex-wrap items-center justify-between gap-4 bg-status-playing text-status-playing-foreground"
      >
        <div className="min-w-0">
          <p className="display-xs">{t("home.kicker")}</p>
          <h2 className="mt-1 display-sm">{t("home.title", { year })}</h2>
          <p className="mt-1">{award ? t("home.done", { game: award.name }) : t("home.body")}</p>
        </div>
        <div className="flex items-center">
          <Button asChild size="sm" variant="outline">
            <Link to="/year-recap" search={{ year }}>
              {t("home.cta")}
            </Link>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="px-2"
            aria-label={t("home.hide")}
            title={t("home.hide")}
            onClick={() => {
              dismissBanner(year);
              setDismissed(year);
            }}
          >
            <CloseIcon />
          </Button>
        </div>
      </Card>
    </div>
  );
}
