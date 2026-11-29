import { useSuspenseQuery } from "@tanstack/react-query";
import { profileQuery } from "@/lib/queries";

/** O próprio perfil de gamer (a rota já carregou no loader). */
export function useGamerProfile() {
  return useSuspenseQuery(profileQuery()).data;
}
