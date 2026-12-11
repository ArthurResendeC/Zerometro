import { queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { statsKeys } from "@/features/stats/queries";

/**
 * Minutos por dia e jogo das últimas 8 semanas, para a previsão do backlog (a conta roda no
 * aparelho). Debaixo de `statsKeys`: toda sessão nova invalida.
 */
export const forecastHistoryQuery = () =>
  queryOptions({
    queryKey: [...statsKeys.all, "forecast-history"] as const,
    queryFn: () => unwrap(api.stats["forecast-history"].$get()),
  });
