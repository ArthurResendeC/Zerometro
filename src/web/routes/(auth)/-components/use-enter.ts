import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { AuthSession } from "@shared/auth";
import { resetDeviceCache } from "@/lib/auth";
import { authKeys } from "@/lib/queries";

/** Depois de aceitar: o cookie já é do perfil; limpa o que for de outro e vai para o início. */
export function useEnter() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return async (session: AuthSession) => {
    await resetDeviceCache(queryClient);
    queryClient.setQueryData(authKeys.session, session);
    await router.navigate({ to: "/" });
  };
}
