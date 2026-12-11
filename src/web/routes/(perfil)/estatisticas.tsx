import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  breakdownQuery,
  heatmapQuery,
  purchasesQuery,
  recordsQuery,
  rhythmQuery,
  timelineQuery,
} from "@/features/stats/queries";

const searchSchema = z.object({
  /** Ano de calendário; sem ano, os últimos 12 meses. */
  ano: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
});

export const Route = createFileRoute("/(perfil)/estatisticas")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ year: search.ano }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(heatmapQuery(deps.year)),
      context.queryClient.ensureQueryData(breakdownQuery(deps.year)),
      context.queryClient.ensureQueryData(rhythmQuery(deps.year)),
      context.queryClient.ensureQueryData(recordsQuery(deps.year)),
      context.queryClient.ensureQueryData(timelineQuery(deps.year)),
      context.queryClient.ensureQueryData(purchasesQuery(deps.year)),
    ]),
});
