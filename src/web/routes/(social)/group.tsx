import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { groupPeriods } from "@shared/group";
import { leaderboardQuery } from "@/features/group/queries";

/** A métrica no endereço (?by=hours): o nome dela, só que em horas no lugar de minutos. */
export const metricParams = {
  hours: "minutes",
  finished: "finished",
  achievements: "achievements",
  streak: "streak",
} as const;
type MetricParam = keyof typeof metricParams;
export const metricParamOf = Object.fromEntries(
  Object.entries(metricParams).map(([param, metric]) => [metric, param]),
) as { [K in MetricParam as (typeof metricParams)[K]]: K };

const searchSchema = z.object({
  period: z.enum(groupPeriods).optional().catch(undefined),
  by: z
    .enum(Object.keys(metricParams) as [MetricParam, ...MetricParam[]])
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute("/(social)/group")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ period: search.period ?? "month" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(leaderboardQuery(deps.period)),
});
