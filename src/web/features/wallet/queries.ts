import { queryOptions } from "@tanstack/react-query";
import { api, unwrap } from "@/lib/api";
import { statsKeys } from "@/features/stats/queries";

/**
 * Carteira de moedas. A chave fica debaixo de `statsKeys`: tudo que mexe nas estatísticas
 * (sessões, conquistas sincronizadas) também mexe no saldo, e já invalida os dois.
 */
export const walletQuery = () =>
  queryOptions({
    queryKey: [...statsKeys.all, "wallet"] as const,
    queryFn: () => unwrap(api.wallet.$get()),
  });
