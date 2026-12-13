import { createLazyFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { EarningRulesCard } from "@/features/wallet/earning-rules-card";
import { useWallet } from "@/features/wallet/use-wallet";
import { WalletBalanceCard } from "@/features/wallet/wallet-balance-card";
import { WalletHistoryCard } from "@/features/wallet/wallet-history-card";

export const Route = createLazyFileRoute("/(profile)/wallet")({ component: WalletPage });

function WalletPage() {
  const { t } = useTranslation("library");
  const wallet = useWallet();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-lg">{t("wl.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("wl.sub")}</p>
      </div>

      {/* No PC, saldo e regras à esquerda e o histórico (que só cresce) ao lado. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* gap, não space-y: a margem da moldura do Card anularia a do space-y. */}
        <div className="flex flex-col gap-6">
          <WalletBalanceCard wallet={wallet} />
          <EarningRulesCard />
        </div>
        <WalletHistoryCard entries={wallet.entries} />
      </div>
    </div>
  );
}
