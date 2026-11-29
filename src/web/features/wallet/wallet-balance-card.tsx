import { Link } from "@tanstack/react-router";
import type { Wallet } from "@shared/economy";
import { CoinIcon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { formatCount, formatDate } from "@/lib/format";

/** O saldo, o atalho para a loja e de onde vieram as moedas. */
export function WalletBalanceCard({ wallet }: { wallet: Wallet }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <CoinIcon className="size-8 text-coin" />
        <span className="display-xl tabular-nums">{formatCount(wallet.balance)}</span>
        <span className="text-muted-foreground">moedas</span>
      </div>
      <Link to="/loja" className="w-fit">
        <span className="display-xs text-primary underline-offset-4 hover:underline">
          Ir à loja →
        </span>
      </Link>
      <p className="text-sm text-muted-foreground">
        {formatCount(wallet.earned.playtime)} de horas jogadas ·{" "}
        {formatCount(wallet.earned.achievement)} de conquistas · rendendo desde{" "}
        {formatDate(wallet.since)}, o seu cadastro.
      </p>
    </Card>
  );
}
