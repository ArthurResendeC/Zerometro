import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useSound } from "@/features/audio/use-sound";
import { api, unwrap } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { walletQuery } from "@/features/wallet/queries";

/**
 * Avisa o criador das vendas dos temas dele (um toast por venda, uma vez só). Confere a cada
 * minuto e ao voltar para a aba; o servidor guarda o que já foi visto.
 */
export function SaleToasts() {
  const { t } = useTranslation("library");
  const queryClient = useQueryClient();
  const { play } = useSound();
  const shown = useRef(new Set<number>());
  const { data: sales } = useQuery({
    queryKey: ["theme-sales", "pending"],
    queryFn: async () => (await unwrap(api.themes.sales.pending.$get())).sales,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    const fresh = (sales ?? []).filter((sale) => !shown.current.has(sale.id));
    if (fresh.length === 0) return;
    for (const sale of fresh) {
      shown.current.add(sale.id);
      toast.success(t("te.saleTitle", { buyer: sale.buyer, theme: sale.themeName }), {
        description: t("te.saleDesc", { n: formatCount(sale.coins) }),
      });
    }
    play("goal-reached");
    void queryClient.invalidateQueries({ queryKey: walletQuery().queryKey });
    void unwrap(api.themes.sales.ack.$post({ json: { ids: fresh.map((sale) => sale.id) } })).catch(
      () => {
        // Sem rede: os avisos voltam na próxima conferência (e o Set evita repetir nesta aba).
      },
    );
  }, [sales, play, queryClient, t]);

  return null;
}
