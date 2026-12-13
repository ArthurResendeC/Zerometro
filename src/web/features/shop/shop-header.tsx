import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CoinIcon } from "@/components/icons";
import { formatCount } from "@/lib/format";

/** Título da loja com o saldo (que leva à carteira). */
export function ShopHeader({ balance }: { balance: number }) {
  const { t } = useTranslation("library");
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
      <div className="mr-auto">
        <h1 className="display-lg">{t("sp.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("sp.sub")}</p>
      </div>
      <Link
        to="/wallet"
        className="flex items-center gap-2 p-1 hover:bg-accent"
        title={t("sp.seeWallet")}
      >
        <CoinIcon className="size-6 text-coin" />
        <span className="display-md tabular-nums">{formatCount(balance)}</span>
      </Link>
    </div>
  );
}
