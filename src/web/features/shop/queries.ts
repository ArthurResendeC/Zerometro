import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { PurchaseInput } from "@shared/items";
import { useSound } from "@/features/audio/use-sound";
import { useTheme } from "@/lib/theme";
import { api, unwrap } from "@/lib/api";
import { itemsQuery, settingsKeys } from "@/features/settings/queries";
import { statsKeys } from "@/features/stats/queries";
import { themeKeys } from "@/features/theme/queries";
import { walletQuery } from "@/features/wallet/queries";
import { onError } from "@/lib/queries";
import { tNs } from "@/lib/i18n";

/** Vitrine da loja (com o saldo): debaixo de `statsKeys` pelo mesmo motivo da carteira. */
export const shopQuery = () =>
  queryOptions({
    queryKey: [...statsKeys.all, "shop"] as const,
    queryFn: () => unwrap(api.shop.$get()),
  });

/**
 * Compra com moedas: atualiza a vitrine, a carteira e os itens do perfil. Um tema comprado já
 * entra em uso na conta e encerra a prévia. Tudo aqui (e não no componente): o botão de comprar
 * some assim que o item vira "seu", e callbacks de um componente desmontado não rodam.
 */
export function usePurchase() {
  const queryClient = useQueryClient();
  const { play } = useSound();
  return useMutation({
    mutationFn: async (input: PurchaseInput) => {
      const shop = await unwrap(api.shop.purchase.$post({ json: input }));
      if (input.kind !== "theme") return { shop, settings: null };
      // A compra já valeu; se aplicar o tema falhar, ele continua escolhível em Aparência.
      const settings = await unwrap(api.settings.$patch({ json: { themeId: input.itemId } })).then(
        (res) => res.settings,
        () => null,
      );
      return { shop, settings };
    },
    onSuccess: ({ shop, settings }, input) => {
      queryClient.setQueryData(shopQuery().queryKey, shop);
      play("goal-reached");
      const name = shop.items.find((i) => i.kind === input.kind && i.id === input.itemId)?.name;
      if (settings) {
        queryClient.setQueryData(settingsKeys.all, settings);
        useTheme.getState().endPreview();
        toast.success(tNs("misc", "shop.ownedInUse", { name }));
      } else {
        toast.success(tNs("misc", "shop.ownedPick", { name }));
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: walletQuery().queryKey }),
        queryClient.invalidateQueries({ queryKey: itemsQuery().queryKey }),
        queryClient.invalidateQueries({ queryKey: themeKeys.all }),
      ]);
    },
    onError,
  });
}
