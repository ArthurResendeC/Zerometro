import { createFileRoute } from "@tanstack/react-router";
import { EarningRulesCard } from "@/features/wallet/earning-rules-card";
import { useWallet } from "@/features/wallet/use-wallet";
import { WalletBalanceCard } from "@/features/wallet/wallet-balance-card";
import { WalletHistoryCard } from "@/features/wallet/wallet-history-card";
import { walletQuery } from "@/lib/queries";

export const Route = createFileRoute("/(perfil)/carteira")({
  loader: ({ context }) => context.queryClient.ensureQueryData(walletQuery()),
  component: WalletPage,
});

function WalletPage() {
  const wallet = useWallet();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-lg">Carteira</h1>
        <p className="mt-2 text-muted-foreground">Moedas para trocar por temas e sons na loja.</p>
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
