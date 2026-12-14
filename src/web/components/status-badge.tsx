import { useTranslation } from "react-i18next";
import { type CompletionSummary, type DisplayState } from "@shared/completions";
import { accountSourceLabels, accountSourceShortLabels, type GameStatus } from "@shared/domain";
import { cn } from "@/lib/utils";
import { type LibraryItem, type LibrarySort, sortValueOf } from "@shared/library";
import { CalendarIcon, CheckIcon, PlayIcon, StarIcon, StatusIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { formatScore } from "@shared/ratings";
import { formatDate } from "@/lib/format";
import { completionBadgeName, completionTypeName } from "@/lib/labels";

/** Status de um jogo (ou "Pós-jogo"): cor + ícone + texto (nunca só cor). */
export function StatusBadge({ status, className }: { status: DisplayState; className?: string }) {
  const { t } = useTranslation("common");
  if (status === "postgame") {
    return (
      <Badge variant="playing" className={className}>
        <PlayIcon />
        {t("status.postgame")}
      </Badge>
    );
  }
  return (
    <Badge variant={status} className={className}>
      <StatusIcon status={status} />
      {t(`status.${status}`)}
    </Badge>
  );
}

/**
 * De onde vem o jogo: as contas ligadas (Steam, PSN) e, sem nenhuma, a plataforma em que joga.
 * Nada se o jogo não tem nem uma nem outra.
 */
export function PlatformBadges({
  item,
  className,
}: {
  item: Pick<LibraryItem, "accounts" | "platformPlayed">;
  className?: string;
}) {
  const badges = item.accounts.length
    ? item.accounts.map((a) => ({
        key: a.source,
        label: accountSourceShortLabels[a.source],
        title: accountSourceLabels[a.source],
      }))
    : item.platformPlayed
      ? [{ key: "platform", label: item.platformPlayed, title: "Plataforma" }]
      : [];
  if (badges.length === 0) return null;
  return (
    <div className={cn("flex flex-col", className)}>
      {badges.map((b) => (
        <Badge key={b.key} variant="account" title={b.title}>
          {b.label}
        </Badge>
      ))}
    </div>
  );
}

/**
 * O selo de conclusão ao lado do de status só acrescenta algo se não repetir o "Zerado": some
 * com o jogo em Zerados, zerado uma vez só e só a história.
 */
export function completionAddsInfo(status: GameStatus, completion: CompletionSummary | null) {
  return (
    completion !== null &&
    !(status === "finished" && completion.best === "main" && completion.count === 1)
  );
}

/** Até onde chegou: "✓ Zerado", "✓ Zerado+" ou "★ 100%" (replays no `title`). */
export function CompletionBadge({
  completion,
  className,
}: {
  completion: CompletionSummary;
  className?: string;
}) {
  const { t } = useTranslation("common");
  const { best, count } = completion;
  const title = [completionTypeName(best), count > 1 && t("completion.times", { count })]
    .filter(Boolean)
    .join(" · ");
  return (
    <Badge variant={best === "full" ? "full" : "finished"} className={className} title={title}>
      {best === "full" ? <StarIcon /> : <CheckIcon />}
      {completionBadgeName(best)}
      {count > 1 && ` ${count}x`}
    </Badge>
  );
}

const sortBadgeTitles: Record<LibrarySort, string> = {
  last_session: "Última sessão",
  started_at: "Começou a jogar",
  rating: "Sua nota",
};
const sortBadgeIcons = { last_session: CalendarIcon, started_at: PlayIcon, rating: StarIcon };

/** O valor que ordena a biblioteca: "📅 21/11/2026", "▶ 03/11/2026" ou "★ 8,4/10". Sem valor, nada. */
export function SortBadge({
  item,
  sort,
  className,
}: {
  item: LibraryItem;
  sort: LibrarySort;
  className?: string;
}) {
  const value = sortValueOf(item, sort);
  if (value === null) return null;
  const Icon = sortBadgeIcons[sort];
  const text = typeof value === "number" ? `${formatScore(value)}/10` : formatDate(value);
  return (
    <Badge
      variant="secondary"
      className={className}
      title={`${sortBadgeTitles[sort]}: ${text}`}
      aria-label={`${sortBadgeTitles[sort]}: ${text}`}
    >
      <Icon />
      {text}
    </Badge>
  );
}
