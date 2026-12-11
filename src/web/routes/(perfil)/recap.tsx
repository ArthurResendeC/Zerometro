import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { isoDateSchema } from "@shared/dates";
import type { RecapPeriod } from "@shared/recap";
import { recapQuery } from "@/features/recap/queries";

/** Período na URL, em português (como os outros filtros). */
export const periodParams = { semana: "week", mes: "month" } as const satisfies Record<
  string,
  RecapPeriod
>;
export type PeriodParam = keyof typeof periodParams;

const searchSchema = z.object({
  /** Sem período, a semana. */
  periodo: z.enum(["semana", "mes"]).optional().catch(undefined),
  /** Qualquer dia do período; sem data, a semana passada ou o mês passado. */
  data: isoDateSchema.optional().catch(undefined),
});

export const Route = createFileRoute("/(perfil)/recap")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    period: periodParams[search.periodo ?? "semana"],
    date: search.data,
  }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(recapQuery(deps.period, deps.date)),
});
