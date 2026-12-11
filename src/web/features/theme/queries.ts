import { queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";

export const themeKeys = { all: ["themes"] as const };

/** Catálogo de temas (oficiais e do grupo) com o que vale agora, a posse e o preço. */
export const themesQuery = () =>
  queryOptions({
    queryKey: themeKeys.all,
    queryFn: async () => (await unwrap(api.themes.$get())).themes,
    staleTime: 5 * 60_000,
  });
