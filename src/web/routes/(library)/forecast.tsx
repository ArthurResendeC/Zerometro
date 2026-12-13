import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { isoDateSchema } from "@shared/dates";
import { completionTypeSchema } from "@shared/domain";
import { forecastStatusSchema, WEEKEND_WEIGHT_MAX, WEEKEND_WEIGHT_MIN } from "@shared/forecast";
import { forecastHistoryQuery } from "@/features/forecast/queries";
import { libraryListQuery } from "@/features/library/queries";

const searchSchema = z.object({
  /** Quais status entram na conta; sem ele, Jogando e Próximos (os Pausados entram depois da fila). */
  include: z.array(forecastStatusSchema).min(1).optional().catch(undefined),
  /** A mesma meta para todos (só a história…); sem ela, a de cada jogo. */
  goal: completionTypeSchema.optional().catch(undefined),
  /** "Quero zerar até": monta o plano. */
  deadline: isoDateSchema.optional().catch(undefined),
  /** Quanto vale um dia de fim de semana no plano; sem ele, o do histórico. */
  weight: z.number().min(WEEKEND_WEIGHT_MIN).max(WEEKEND_WEIGHT_MAX).optional().catch(undefined),
});

export const Route = createFileRoute("/(library)/forecast")({
  validateSearch: searchSchema,
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(libraryListQuery()),
      context.queryClient.ensureQueryData(forecastHistoryQuery()),
    ]),
});
