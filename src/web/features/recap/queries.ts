import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import type { RecapPeriod } from "@shared/recap";
import { api, unwrap } from "@/lib/api";
import { statsKeys } from "@/features/stats/queries";

/** Recap da semana ou do mês que contém `date` (sem data: o último período fechado). */
export const recapQuery = (period: RecapPeriod, date?: string) =>
  queryOptions({
    queryKey: [...statsKeys.all, "recap", period, date ?? "last"],
    queryFn: () => unwrap(api.stats.recap.$get({ query: date ? { period, date } : { period } })),
    placeholderData: keepPreviousData,
  });
