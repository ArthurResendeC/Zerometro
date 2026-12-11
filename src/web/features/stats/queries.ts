import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";

export const statsKeys = { all: ["stats"] as const };

export const statsQuery = () =>
  queryOptions({
    queryKey: statsKeys.all,
    queryFn: () => unwrap(api.stats.$get()),
  });

/** Sem ano: os últimos 12 meses. Fica sob statsKeys.all, então é invalidado junto com as stats. */
export const heatmapQuery = (year?: number) =>
  queryOptions({
    queryKey: [...statsKeys.all, "heatmap", year ?? "rolling"],
    queryFn: () => unwrap(api.stats.heatmap.$get({ query: year ? { year: String(year) } : {} })),
    placeholderData: keepPreviousData,
  });

export const breakdownQuery = (year?: number) =>
  queryOptions({
    queryKey: [...statsKeys.all, "breakdown", year ?? "rolling"],
    queryFn: () => unwrap(api.stats.breakdown.$get({ query: year ? { year: String(year) } : {} })),
    placeholderData: keepPreviousData,
  });

/** Perfil de gamer: fica com as estatísticas, para ser invalidado junto quando os jogos mudam. */
export const profileQuery = () =>
  queryOptions({
    queryKey: [...statsKeys.all, "profile"],
    queryFn: () => unwrap(api.profile.$get()),
  });

export const rhythmQuery = (year?: number) =>
  queryOptions({
    queryKey: [...statsKeys.all, "rhythm", year ?? "rolling"],
    queryFn: () => unwrap(api.stats.rhythm.$get({ query: year ? { year: String(year) } : {} })),
    placeholderData: keepPreviousData,
  });

export const recordsQuery = (year?: number) =>
  queryOptions({
    queryKey: [...statsKeys.all, "records", year ?? "rolling"],
    queryFn: () => unwrap(api.stats.records.$get({ query: year ? { year: String(year) } : {} })),
    placeholderData: keepPreviousData,
  });

export const purchasesQuery = (year?: number) =>
  queryOptions({
    queryKey: [...statsKeys.all, "purchases", year ?? "rolling"],
    queryFn: () => unwrap(api.stats.purchases.$get({ query: year ? { year: String(year) } : {} })),
    placeholderData: keepPreviousData,
  });

export const timelineQuery = (year?: number) =>
  queryOptions({
    queryKey: [...statsKeys.all, "timeline", year ?? "rolling"],
    queryFn: () => unwrap(api.stats.timeline.$get({ query: year ? { year: String(year) } : {} })),
    placeholderData: keepPreviousData,
  });
