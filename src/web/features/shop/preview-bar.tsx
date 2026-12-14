import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { shopQuery } from "@/features/shop/queries";
import { useTheme } from "@/lib/theme";
import { PurchaseButton } from "./purchase-button";
import { themeName } from "@/lib/labels";

/**
 * Faixa fixa enquanto um tema está em prévia: dá para navegar pelo app inteiro com ele e, dali
 * mesmo, comprar ou voltar ao tema da conta.
 */
export function PreviewBar() {
  const { t } = useTranslation("library");
  const { preview, previewCss, endPreview } = useTheme();
  const { data: shop } = useQuery({ ...shopQuery(), enabled: preview !== null });
  // Um rascunho do editor de temas: o editor tem os próprios controles.
  if (!preview || previewCss) return null;

  const item = shop?.items.find((i) => i.kind === "theme" && i.id === preview.id);
  return (
    <output className="sticky bottom-0 z-40 block border-t-(length:--rule-thick) border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
        <p className="mr-auto">
          <span className="text-muted-foreground">{t("sp.previewLabel")} </span>
          {themeName(preview)}
        </p>
        {item && !item.owned && item.price !== null && shop && (
          <PurchaseButton item={{ ...item, price: item.price }} balance={shop.balance} />
        )}
        <Button size="sm" variant="outline" onClick={endPreview}>
          {t("sp.backToMine")}
        </Button>
      </div>
    </output>
  );
}
