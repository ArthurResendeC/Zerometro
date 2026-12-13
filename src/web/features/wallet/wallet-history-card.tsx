import type { CoinEntry } from "@shared/economy";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { formatCount, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { describeEntry } from "./describe-entry";

/** Os lançamentos da carteira, do mais recente para o mais antigo. */
export function WalletHistoryCard({ entries }: { entries: CoinEntry[] }) {
  const { t } = useTranslation("library");
  return (
    <Card>
      <h2 className="display-xs">{t("wl.history")}</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("wl.empty")}</p>
      ) : (
        <ol className="divide-y-(length:--rule) divide-border">
          {entries.map((entry) => (
            <WalletEntryRow key={entry.id} entry={entry} />
          ))}
        </ol>
      )}
    </Card>
  );
}

function WalletEntryRow({ entry }: { entry: CoinEntry }) {
  const { t } = useTranslation("library");
  return (
    <li className="flex items-baseline gap-3 py-2">
      <span className="min-w-0 flex-1">
        <span className="block">{describeEntry(entry, t)}</span>
        {/* As horas já dizem o dia; a data do lançamento só aparece no resto. */}
        {(entry.reason !== "playtime" || entry.details.adjustment) && (
          <span className="text-sm text-muted-foreground">
            {formatDate(entry.createdAt.slice(0, 10))}
          </span>
        )}
      </span>
      <span
        className={cn(
          "display-xs tabular-nums",
          entry.amount > 0 ? "text-score-good" : "text-destructive",
        )}
      >
        {entry.amount > 0 ? "+" : "−"}
        {formatCount(Math.abs(entry.amount))}
      </span>
    </li>
  );
}
