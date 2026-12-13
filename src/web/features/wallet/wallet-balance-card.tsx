import { Link } from "@tanstack/react-router";
import type { Wallet } from "@shared/economy";
import { useTranslation } from "react-i18next";
import { CoinIcon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { formatCount, formatDate } from "@/lib/format";

/** O saldo, o atalho para a loja e de onde vieram as moedas. */
export function WalletBalanceCard({ wallet }: { wallet: Wallet }) {
  const { t } = useTranslation("library");
  return (
    <Card>
      <div className="flex items-center gap-3">
        <CoinIcon className="size-8 text-coin" />
        <span className="display-xl tabular-nums">{formatCount(wallet.balance)}</span>
        <span className="text-muted-foreground">{t("wl.coins")}</span>
      </div>
      <Link to="/shop" className="w-fit">
        <span className="display-xs text-primary underline-offset-4 hover:underline">
          {t("wl.toShop")}
        </span>
      </Link>
      <p className="text-sm text-muted-foreground">
        {t("wl.earned", {
          playtime: formatCount(wallet.earned.playtime),
          ach: formatCount(wallet.earned.achievement),
          date: formatDate(wallet.since),
        })}
      </p>
    </Card>
  );
}
