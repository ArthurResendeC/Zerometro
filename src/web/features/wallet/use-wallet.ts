import { useSuspenseQuery } from "@tanstack/react-query";
import { walletQuery } from "@/lib/queries";

/** Saldo, ganhos e histórico da carteira (a rota já carregou no loader). */
export function useWallet() {
  return useSuspenseQuery(walletQuery()).data;
}
