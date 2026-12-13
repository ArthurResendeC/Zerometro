import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { isoDateSchema } from "@shared/dates";
import { recapPeriods } from "@shared/recap";
import { recapQuery } from "@/features/recap/queries";

const searchSchema = z.object({
  /** Sem período, a semana. */
  period: z.enum(recapPeriods).optional().catch(undefined),
  /** Qualquer dia do período; sem data, a semana passada ou o mês passado. */
  date: isoDateSchema.optional().catch(undefined),
});

export const Route = createFileRoute("/(profile)/recap")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ period: search.period ?? "week", date: search.date }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(recapQuery(deps.period, deps.date)),
});
