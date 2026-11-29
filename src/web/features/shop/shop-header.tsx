import { Link } from "@tanstack/react-router";
import { CoinIcon } from "@/components/icons";
import { formatCount } from "@/lib/format";

/** Título da loja com o saldo (que leva à carteira). */
export function ShopHeader({ balance }: { balance: number }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
      <div className="mr-auto">
        <h1 className="display-lg">Loja</h1>
        <p className="mt-2 text-muted-foreground">
          Temas e sons para o seu Zerômetro, com as moedas que você ganha jogando.
        </p>
      </div>
      <Link
        to="/carteira"
        className="flex items-center gap-2 p-1 hover:bg-accent"
        title="Ver a carteira"
      >
        <CoinIcon className="size-6 text-coin" />
        <span className="display-md tabular-nums">{formatCount(balance)}</span>
      </Link>
    </div>
  );
}
