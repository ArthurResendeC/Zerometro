import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { NativeSelect } from "@/components/ui/native-select";
import { memberStatsQuery } from "@/features/group/queries";
import { ActivityHeatmap } from "@/features/stats/activity-heatmap";
import { GamesCard, GenresCard } from "@/features/stats/breakdown-cards";
import { PurchasesSection } from "@/features/stats/purchases-section";
import { RecordsSection } from "@/features/stats/records-section";
import { RhythmSection } from "@/features/stats/rhythm-section";
import { TimelineSection } from "@/features/stats/timeline-section";

const route = getRouteApi("/(social)/friend/$handle");

export function StatsTab({ handle, person }: { handle: string; person: string }) {
  const { t } = useTranslation("library");
  const { year } = route.useSearch();
  const navigate = route.useNavigate();
  const { data: stats } = useSuspenseQuery(memberStatsQuery(handle, year));

  return (
    <div className="space-y-6">
      <NativeSelect
        aria-label={t("gp.period")}
        value={year ?? ""}
        onChange={(e) =>
          navigate({
            search: (prev) => ({
              ...prev,
              year: e.target.value ? Number(e.target.value) : undefined,
            }),
            replace: true,
          })
        }
        className="w-52"
      >
        <option value="">{t("fr.last12")}</option>
        {stats.years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </NativeSelect>

      {stats.heatmap && <ActivityHeatmap key={year ?? "rolling"} heatmap={stats.heatmap} />}

      {stats.breakdown && (
        <div className="grid grid-cols-1 gap-x-4 gap-y-6 lg:grid-cols-2">
          <GenresCard breakdown={stats.breakdown} />
          <GamesCard breakdown={stats.breakdown} />
        </div>
      )}

      {stats.timeline && <TimelineSection timeline={stats.timeline} person={person} />}
      {stats.rhythm && <RhythmSection rhythm={stats.rhythm} person={person} />}
      {stats.records && <RecordsSection records={stats.records} />}
      {stats.purchases && <PurchasesSection purchases={stats.purchases} person={person} />}
    </div>
  );
}
