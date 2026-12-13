import { useTranslation } from "react-i18next";
import type { ShopItem } from "@shared/items";
import { CoinIcon } from "@/components/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/format";
import { usePurchase } from "@/features/shop/queries";

/**
 * "Comprar · 250": confirma e compra (o que acontece depois, em `usePurchase`). Sem saldo, o botão
 * fica desabilitado e diz quanto falta.
 */
export function PurchaseButton({
  item,
  balance,
  size = "sm",
}: {
  item: ShopItem & { price: number };
  balance: number;
  size?: "sm" | "default";
}) {
  const { t } = useTranslation("library");
  const purchase = usePurchase();
  const missing = item.price - balance;

  if (missing > 0) {
    return (
      <Button size={size} variant="secondary" disabled>
        {t("sp.missing", { n: formatCount(missing) })} <CoinIcon />
      </Button>
    );
  }

  const buy = () => purchase.mutate({ kind: item.kind, itemId: item.id });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size={size} disabled={purchase.isPending}>
          {t("sp.buy", { n: formatCount(item.price) })} <CoinIcon />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("sp.buyTitle", { name: item.name })}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("sp.buyDesc", {
              price: formatCount(item.price),
              left: formatCount(balance - item.price),
            })}
            {item.kind === "theme" && t("sp.buyThemeNote")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("sp.notNow")}</AlertDialogCancel>
          <AlertDialogAction onClick={buy}>{t("sp.buyAction")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
