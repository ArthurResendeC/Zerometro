import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { UpdateSettingsInput } from "@shared/settings";
import { api, unwrap } from "@/lib/api";
import { ratingKeys } from "@/features/rating/queries";
import { statsKeys } from "@/features/stats/queries";
import { i18n } from "@/lib/i18n";
import { onError } from "@/lib/queries";

export const settingsKeys = { all: ["settings"] as const };

export const settingsQuery = () =>
  queryOptions({
    queryKey: settingsKeys.all,
    queryFn: async () => (await unwrap(api.settings.$get())).settings,
  });

/** Itens de personalização que o perfil tem (temas, pacotes de som), incluindo os grátis. */
export const itemsQuery = () =>
  queryOptions({
    queryKey: ["me", "items"] as const,
    queryFn: async () => (await unwrap(api.me.items.$get())).items,
  });

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: UpdateSettingsInput) =>
      (await unwrap(api.settings.$patch({ json: patch }))).settings,
    onSuccess: (settings) => {
      queryClient.setQueryData(settingsKeys.all, settings);
      toast.success(i18n.t("saved", { ns: "settings" }));
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: statsKeys.all }),
        queryClient.invalidateQueries({ queryKey: ratingKeys.all }),
      ]);
    },
    onError,
  });
}
