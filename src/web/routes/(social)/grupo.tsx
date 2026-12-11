import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { leaderboardQuery } from "@/features/group/queries";

export const periodParams = { semana: "week", mes: "month", ano: "year", sempre: "all" } as const;
export const metricParams = {
  horas: "minutes",
  zerados: "finished",
  conquistas: "achievements",
  ofensiva: "streak",
} as const;
const invert = <T extends Record<string, string>>(o: T) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])) as { [K in keyof T as T[K]]: K };
export const periodParamOf = invert(periodParams);
export const metricParamOf = invert(metricParams);

const searchSchema = z.object({
  periodo: z.enum(["semana", "mes", "ano", "sempre"]).optional().catch(undefined),
  por: z.enum(["horas", "zerados", "conquistas", "ofensiva"]).optional().catch(undefined),
});

export const Route = createFileRoute("/(social)/grupo")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ period: periodParams[search.periodo ?? "mes"] }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(leaderboardQuery(deps.period)),
});
