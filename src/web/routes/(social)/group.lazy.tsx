import { metricParamOf, metricParams } from "./group";
import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { type GroupMetric, type GroupPeriod, groupPeriods } from "@shared/group";
import { QueryTabs } from "@/components/query-tabs";
import { Card } from "@/components/ui/card";
import { leaderboardQuery } from "@/features/group/queries";
import { metricKeys, metricShortKeys } from "./-components/group-metrics";
import { Highlights } from "./-components/highlights";
import { MemberRow } from "./-components/member-row";

export const Route = createLazyFileRoute("/(social)/group")({ component: GroupPage });

const medals = ["🥇", "🥈", "🥉"];

function GroupPage() {
  const { t } = useTranslation("library");
  const search = Route.useSearch();
  const period: GroupPeriod = search.period ?? "month";
  const metric: GroupMetric = metricParams[search.by ?? "hours"];
  const { data: board } = useSuspenseQuery(leaderboardQuery(period));
  // Empates: quem jogou mais horas no período fica na frente.
  const ranked = board.members.toSorted((a, b) => b[metric] - a[metric] || b.minutes - a.minutes);
  const top = Math.max(1, ...ranked.map((m) => m[metric]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display-lg">{t("gp.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("gp.sub")}</p>
      </div>

      {board.meHidden && (
        <Card className="text-sm">
          {t("gp.outOfRank")}{" "}
          <Link to="/settings" search={{ section: "social" }} className="text-info underline">
            {t("gp.turnOn")}
          </Link>
          {t("gp.toJoin")}
        </Card>
      )}

      <Highlights members={board.members} />

      <div className="flex flex-wrap items-start gap-x-2">
        <QueryTabs
          label={t("gp.period")}
          value={period}
          tabs={groupPeriods.map((value) => ({
            value,
            search: { period: value === "month" ? undefined : value },
            label: t(`gp.period.${value}`),
          }))}
        />
        <QueryTabs
          label={t("gp.sortBy")}
          value={metric}
          tabs={metricKeys.map((value) => ({
            value,
            search: { by: value === "minutes" ? undefined : metricParamOf[value] },
            label: t(`gp.metric.${value}`),
            short: metricShortKeys[value] ? t(metricShortKeys[value]) : undefined,
          }))}
        />
      </div>

      {ranked.length === 0 ? (
        <Card className="text-muted-foreground">{t("gp.empty")}</Card>
      ) : (
        <ol className="space-y-3">
          {ranked.map((member, index) => (
            <li key={member.userId}>
              <MemberRow
                member={member}
                position={index + 1}
                metric={metric}
                ratio={member[metric] / top}
                medal={member[metric] > 0 ? medals[index] : undefined}
              />
            </li>
          ))}
        </ol>
      )}
      {metric === "streak" ? (
        <p className="text-xs text-muted-foreground">{t("gp.streakNote")}</p>
      ) : metric === "minutes" && period === "all" ? (
        <p className="text-xs text-muted-foreground">{t("gp.allNote")}</p>
      ) : null}
    </div>
  );
}
