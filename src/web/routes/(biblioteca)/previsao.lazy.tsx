import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ForecastView } from "@/features/forecast/forecast-view";
import { forecastHistoryQuery } from "@/features/forecast/queries";
import { libraryListQuery } from "@/features/library/queries";

export const Route = createLazyFileRoute("/(biblioteca)/previsao")({ component: ForecastPage });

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
