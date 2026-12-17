import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { statsKeys } from "@/features/stats/queries";

// A retrospectiva do ano e o voto do jogo do ano. Tudo sob a chave das estatísticas: o grupo, o
// perfil e a página do jogo mostram o jogo do ano, e invalidar as stats atualiza todos.

const yearRecapKey = [...statsKeys.all, "year-recap"] as const;

/** Sem ano, o mais recente aberto. */
export const yearRecapQuery = (year?: number) =>
  queryOptions({
    queryKey: [...yearRecapKey, year ?? "latest"],
    queryFn: () =>
      unwrap(api.stats["year-recap"].$get({ query: year ? { year: String(year) } : {} })),
  });

/** Os jogos do ano de quem está logado, do ano mais recente ao mais antigo. */
export const yearAwardsQuery = () =>
  queryOptions({
    queryKey: [...statsKeys.all, "year-awards"],
    queryFn: () => unwrap(api.stats["year-awards"].$get()),
  });

export function useSetYearAward() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { year: number; gameId: number }) =>
      unwrap(api.stats["year-recap"].award.$put({ json: input })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: statsKeys.all }),
  });
}
