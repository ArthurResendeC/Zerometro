import { queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";

export const feedsQuery = () =>
  queryOptions({
    queryKey: ["feeds"],
    queryFn: async () => (await unwrap(api.feeds.$get())).feeds,
    // O servidor atualiza as listas 1x por dia.
    staleTime: 60 * 60_000,
  });
