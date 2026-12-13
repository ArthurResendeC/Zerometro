import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { todayIn } from "@shared/dates";
import { forecastBacklog } from "@shared/forecast";
import { HourglassIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDayCount, formatLongDate, formatMinutes } from "@/lib/format";
import { forecastHistoryQuery } from "@/features/forecast/queries";
import { libraryListQuery } from "@/features/library/queries";

/** Resumo da previsão no Início ("no seu ritmo, termina em março"), com o atalho para a página. */
export function ForecastCard() {
  const { t } = useTranslation("library");
  const library = useQuery(libraryListQuery());
  const history = useQuery(forecastHistoryQuery());
  const today = todayIn();
  const forecast = useMemo(
    () =>
      library.data && history.data
        ? forecastBacklog(library.data.items, history.data, { today })
        : null,
    [library.data, history.data, today],
  );
  if (!forecast) return null;
  const { finish, games } = forecast;

  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <h2 className="flex items-center gap-2 display-xs text-muted-foreground">
          <HourglassIcon /> {t("fc.card.title")}
        </h2>
        <p>
          {games.length === 0
            ? t("fc.card.none")
            : finish.on
              ? t("fc.card.finish", { date: formatLongDate(finish.on, today) })
              : t("fc.card.noPace")}
        </p>
        {games.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("fc.card.left", {
              time: formatMinutes(Math.round(forecast.totalRemainingMinutes)),
              days: finish.days ? t("fc.card.days", { days: formatDayCount(finish.days) }) : "",
            })}
          </p>
        )}
      </div>
      <Button asChild size="sm" variant="outline">
        <Link to="/forecast">{t("fc.card.seePlan")}</Link>
      </Button>
    </Card>
  );
}
