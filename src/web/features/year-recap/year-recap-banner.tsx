import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { todayIn } from "@shared/dates";
import { latestRecapYear } from "@shared/year-recap";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { yearAwardsQuery } from "./queries";

// O convite para a retrospectiva na tela inicial: só em dezembro e janeiro (a época de olhar para
// o ano). Com o jogo do ano já eleito, mostra qual foi.

const SEASON_MONTHS = new Set(["12", "01"]);

export function YearRecapBanner() {
  const { t } = useTranslation("yearRecap");
  const today = todayIn();
  const inSeason = SEASON_MONTHS.has(today.slice(5, 7));
  const year = latestRecapYear(today);
  const { data: awards } = useQuery({ ...yearAwardsQuery(), enabled: inSeason });
  if (!inSeason) return null;
  const award = awards?.find((a) => a.year === year);

  // O m-1 do Card anularia a margem do space-y de quem o usa: a div leva a margem.
  return (
    <div>
      <Card className="flex-row flex-wrap items-center justify-between gap-4 bg-status-playing text-status-playing-foreground">
        <div className="min-w-0">
          <p className="display-xs opacity-80">{t("home.kicker")}</p>
          <h2 className="mt-1 display-sm">{t("home.title", { year })}</h2>
          <p className="mt-1">{award ? t("home.done", { game: award.name }) : t("home.body")}</p>
        </div>
        <Button
          asChild
          size="sm"
          variant="outline"
          className="border-current bg-transparent text-current"
        >
          <Link to="/year-recap" search={{ year }}>
            {t("home.cta")}
          </Link>
        </Button>
      </Card>
    </div>
  );
}
