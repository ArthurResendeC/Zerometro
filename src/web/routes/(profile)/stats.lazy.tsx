import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { todayIn } from "@shared/dates";
import { latestRecapYear } from "@shared/year-recap";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { ActivityHeatmap } from "@/features/stats/activity-heatmap";
import { GamesCard, GenresCard } from "@/features/stats/breakdown-cards";
import { DayGamesDialog } from "@/features/stats/day-games-dialog";
import { PurchasesSection } from "@/features/stats/purchases-section";
import { RhythmSection } from "@/features/stats/rhythm-section";
import { TimelineSection } from "@/features/stats/timeline-section";
import {
  breakdownQuery,
  heatmapQuery,
  purchasesQuery,
  rhythmQuery,
  timelineQuery,
} from "@/features/stats/queries";

export const Route = createLazyFileRoute("/(profile)/stats")({ component: StatsPage });

function StatsPage() {
  const { t } = useTranslation("library");
  const { year } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: heatmap } = useSuspenseQuery(heatmapQuery(year));
  const [openDay, setOpenDay] = useState<string | null>(null);
  const { data: breakdown } = useSuspenseQuery(breakdownQuery(year));
  const { data: rhythm } = useSuspenseQuery(rhythmQuery(year));
  // const { data: records } = useSuspenseQuery(recordsQuery(year));
  const { data: timeline } = useSuspenseQuery(timelineQuery(year));
  const { data: purchases } = useSuspenseQuery(purchasesQuery(year));
  const period = year ? t("st.periodYear", { year }) : t("st.periodRolling");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display-lg">{t("st.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("st.subtitle", { period })}</p>
      </div>

      {/* O m-1 do Card anularia a margem do space-y: a div leva a margem. */}
      <div>
        <RecapCard />
      </div>

      {/* Filtro acima de tudo o que ele recorta. */}
      <NativeSelect
        aria-label={t("st.period")}
        value={year ?? ""}
        onChange={(e) =>
          navigate({ search: { year: e.target.value ? Number(e.target.value) : undefined } })
        }
        className="w-52"
      >
        <option value="">{t("st.last12")}</option>
        {heatmap.years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </NativeSelect>

      <ActivityHeatmap key={year ?? "rolling"} heatmap={heatmap} onDayClick={setOpenDay} />
      <DayGamesDialog date={openDay} onClose={() => setOpenDay(null)} />

      <div className="grid grid-cols-1 gap-x-4 gap-y-6 lg:grid-cols-2">
        <GenresCard breakdown={breakdown} />
        <GamesCard breakdown={breakdown} />
      </div>

      <TimelineSection timeline={timeline} />

      <RhythmSection rhythm={rhythm} />

      {/* <RecordsSection records={records} /> */}

      <PurchasesSection purchases={purchases} />
    </div>
  );
}

/** Atalho para o recap em slides do último período fechado. */
function RecapCard() {
  const { t } = useTranslation("library");
  const { t: ty } = useTranslation("yearRecap");
  const year = latestRecapYear(todayIn());
  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="display-xs text-muted-foreground">{t("st.recap")}</h2>
        <p className="mt-1">{t("st.recapText")}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button asChild size="sm">
          <Link to="/recap" search={{ period: "week" }}>
            {t("st.lastWeek")}
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link to="/recap" search={{ period: "month" }}>
            {t("st.lastMonth")}
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link to="/year-recap" search={{ year }}>
            {ty("open", { year })}
          </Link>
        </Button>
      </div>
    </Card>
  );
}
