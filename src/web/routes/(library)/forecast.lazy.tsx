import { createLazyFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ForecastView } from "@/features/forecast/forecast-view";
import { forecastHistoryQuery } from "@/features/forecast/queries";
import { libraryListQuery } from "@/features/library/queries";

export const Route = createLazyFileRoute("/(library)/forecast")({ component: ForecastPage });

function ForecastPage() {
  const { t } = useTranslation("library");
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: library } = useSuspenseQuery(libraryListQuery());
  const { data: history } = useSuspenseQuery(forecastHistoryQuery());

  return (
    <div className="space-y-8">
      <div>
        <h1 className="display-lg">{t("fc.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("fc.intro")}</p>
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
