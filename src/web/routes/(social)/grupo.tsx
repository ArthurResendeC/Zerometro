import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { type GroupMetric, type GroupPeriod, groupPeriodLabels, groupPeriods } from "@shared/group";
import { QueryTabs } from "@/components/query-tabs";
import { Card } from "@/components/ui/card";
import { leaderboardQuery } from "@/features/group/queries";
import { metricLabels, metricShort } from "./-components/group-metrics";
import { Highlights } from "./-components/highlights";
import { MemberRow } from "./-components/member-row";

// O ranking entre os amigos da instância: horas, zerados, conquistas e ofensiva, por período.

const periodParams = { semana: "week", mes: "month", ano: "year", sempre: "all" } as const;
const metricParams = {
  horas: "minutes",
  zerados: "finished",
  conquistas: "achievements",
  ofensiva: "streak",
} as const;
const invert = <T extends Record<string, string>>(o: T) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])) as { [K in keyof T as T[K]]: K };
const periodParamOf = invert(periodParams);
const metricParamOf = invert(metricParams);

const searchSchema = z.object({
  periodo: z.enum(["semana", "mes", "ano", "sempre"]).optional().catch(undefined),
  por: z.enum(["horas", "zerados", "conquistas", "ofensiva"]).optional().catch(undefined),
});

export const Route = createFileRoute("/(social)/grupo")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ period: periodParams[search.periodo ?? "mes"] }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(leaderboardQuery(deps.period)),
  component: GroupPage,
});

const medals = ["🥇", "🥈", "🥉"];

function GroupPage() {
  const search = Route.useSearch();
  const period: GroupPeriod = periodParams[search.periodo ?? "mes"];
  const metric: GroupMetric = metricParams[search.por ?? "horas"];
  const { data: board } = useSuspenseQuery(leaderboardQuery(period));
  // Empates: quem jogou mais horas no período fica na frente.
  const ranked = board.members.toSorted((a, b) => b[metric] - a[metric] || b.minutes - a.minutes);
  const top = Math.max(1, ...ranked.map((m) => m[metric]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="display-lg">Grupo</h1>
        <p className="mt-2 text-muted-foreground">
          Quem mais jogou, zerou e conquistou entre os amigos desta instância.
        </p>
      </div>

      {board.meHidden && (
        <Card className="text-sm">
          Você está fora do ranking.{" "}
          <Link to="/ajustes" search={{ secao: "social" }} className="text-info underline">
            Ligue "Aparecer no grupo" nos ajustes
          </Link>{" "}
          para entrar.
        </Card>
      )}

      <Highlights members={board.members} />

      <div className="flex flex-wrap items-start gap-x-2">
        <QueryTabs
          label="Período"
          value={period}
          tabs={groupPeriods.map((value) => ({
            value,
            search: { periodo: value === "month" ? undefined : periodParamOf[value] },
            label: groupPeriodLabels[value],
          }))}
        />
        <QueryTabs
          label="Ordenar por"
          value={metric}
          tabs={(Object.keys(metricLabels) as GroupMetric[]).map((value) => ({
            value,
            search: { por: value === "minutes" ? undefined : metricParamOf[value] },
            label: metricLabels[value],
            short: metricShort[value],
          }))}
        />
      </div>

      {ranked.length === 0 ? (
        <Card className="text-muted-foreground">
          Ninguém no grupo ainda. O admin convida amigos nos ajustes.
        </Card>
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
        <p className="text-xs text-muted-foreground">
          A ofensiva é a de agora (não depende do período), com o mínimo diário de cada um.
        </p>
      ) : metric === "minutes" && period === "all" ? (
        <p className="text-xs text-muted-foreground">
          Em "Sempre", as horas são o total da biblioteca, com o tempo de antes do Zerômetro e o da
          Steam.
        </p>
      ) : null}
    </div>
  );
}
