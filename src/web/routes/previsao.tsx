import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { isoDateSchema } from "@shared/dates";
import { completionTypeSchema } from "@shared/domain";
import { forecastStatusSchema, WEEKEND_WEIGHT_MAX, WEEKEND_WEIGHT_MIN } from "@shared/forecast";
import { ForecastView } from "@/features/forecast/forecast-view";
import { forecastHistoryQuery, libraryListQuery } from "@/lib/queries";

const searchSchema = z.object({
  /** Quais status entram na conta; sem ele, Jogando e Próximos (os Pausados entram depois da fila). */
  incluir: z.array(forecastStatusSchema).min(1).optional().catch(undefined),
  /** A mesma meta para todos (só a história…); sem ela, a de cada jogo. */
  meta: completionTypeSchema.optional().catch(undefined),
  /** "Quero zerar até": monta o plano. */
  prazo: isoDateSchema.optional().catch(undefined),
  /** Quanto vale um dia de fim de semana no plano; sem ele, o do histórico. */
  peso: z.number().min(WEEKEND_WEIGHT_MIN).max(WEEKEND_WEIGHT_MAX).optional().catch(undefined),
});
export type ForecastSearch = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/previsao")({
  validateSearch: searchSchema,
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(libraryListQuery()),
      context.queryClient.ensureQueryData(forecastHistoryQuery()),
    ]),
  component: ForecastPage,
});

function ForecastPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: library } = useSuspenseQuery(libraryListQuery());
  const { data: history } = useSuspenseQuery(forecastHistoryQuery());

  return (
    <div className="space-y-8">
      <div>
        <h1 className="display-lg">Previsão do backlog</h1>
        <p className="mt-2 text-muted-foreground">
          Quanto falta para zerar o que você está jogando e a fila de Próximos, no seu ritmo ou com
          um prazo.
        </p>
      </div>
      <ForecastView
        items={library.items}
        history={history}
        search={search}
        onSearch={(patch) =>
          navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true, resetScroll: false })
        }
      />
    </div>
  );
}
