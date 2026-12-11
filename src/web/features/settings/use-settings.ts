import { useSuspenseQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/features/settings/queries";

/** As preferências do perfil (a rota já carregou no loader). */
export function useSettings() {
  return useSuspenseQuery(settingsQuery()).data;
}
