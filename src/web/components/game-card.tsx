import { formatScore } from "@shared/ratings";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { LibraryItem, LibrarySort } from "@shared/library";
import { GameCover } from "@/components/game-cover";
import { LastNoteLine } from "@/components/last-note";
import {
  CompletionBadge,
  completionAddsInfo,
  PlatformBadges,
  SortBadge,
  StatusBadge,
} from "@/components/status-badge";
import { XpBar } from "@/components/ui/progress";
import { useCoverTransition } from "@/features/game/cover-transition";
import { formatMinutes, formatPercent } from "@/lib/format";
import { currentLocale } from "@/lib/i18n";

interface GameCardProps {
  item: LibraryItem;
  /** Mostra o status sobre a capa (útil na aba "Todos"). */
  showStatus?: boolean;
  /** Mostra no canto da capa o valor do critério que ordena a lista (data, nota). */
  sortBadge?: LibrarySort;
  /** Selos da conta (Steam, PSN) ou da plataforma, embaixo à direita (ajuste do perfil). */
  platformBadges?: boolean;
}

/** Card de jogo em forma de cartucho: ranhuras no topo, capa como rótulo, progresso como barra de XP. */
export function GameCard({
  item,
  showStatus = false,
  sortBadge,
  platformBadges = false,
}: GameCardProps) {
  const { t } = useTranslation("common");
  const played = item.minutesPlayed > 0;
  // Conquistas desbloqueadas contam mesmo sem tempo registrado.
  const barShown =
    item.progress !== null &&
    (played || (item.progressGoal === "achievements" && item.progress > 0));
  // Pós-jogo sempre aparece (está na aba "Jogando", mas já foi zerado).
  const statusShown = showStatus || item.displayState === "postgame";
  // Sem o selo de status, o de conclusão sempre aparece; com ele, só se não repetir o "Zerado".
  const { completion } = item;
  const completionShown =
    completion !== null && (!statusShown || completionAddsInfo(item.status, completion));
  const { ref: coverRef, onClick: openCover } = useCoverTransition<HTMLDivElement>(item.igdbId);

  return (
    <Link
      to="/game/$igdbId"
      params={{ igdbId: item.igdbId }}
      onClick={openCover}
      className="group flex flex-col gap-2.5 focus-visible:outline-none select-none"
    >
      <div
        ref={coverRef}
        className="relative frame-space bg-card px-2.5 pt-3.5 pb-2.5 pixel-frame transition-transform ease-(--ease-ui) group-hover:-translate-y-1 group-hover:pixel-drop group-focus-visible:-translate-y-1 group-focus-visible:outline-[3px] group-focus-visible:outline-offset-[7px] group-focus-visible:outline-ring group-focus-visible:outline-solid before:absolute before:inset-x-6 before:top-1 before:h-1.5 before:bg-(image:--card-ridge)"
      >
        <div className="relative">
          <GameCover name={item.name} imageId={item.coverImageId} />
          {/* Empilhados: lado a lado não cabem na capa estreita do celular. */}
          <div className="absolute top-1 left-1 flex flex-col items-start">
            {statusShown && <StatusBadge status={item.displayState} />}
            {sortBadge && <SortBadge item={item} sort={sortBadge} />}
          </div>
          {platformBadges && (
            <PlatformBadges item={item} className="absolute right-1 bottom-1 items-end" />
          )}
          {completionShown && (
            <CompletionBadge completion={completion} className="absolute bottom-1 left-1" />
          )}
        </div>
      </div>
      <div className="space-y-1">
        {/* Sempre a altura de duas linhas: tempo e barra de XP ficam alinhados entre os cards. */}
        <p className="line-clamp-2 min-h-12 text-lg leading-6">{item.name}</p>
        <p className="text-xs text-muted-foreground">
          {played ? formatMinutes(item.minutesPlayed) : (item.releaseYear ?? "—")}
          {barShown && ` · ${formatPercent(item.progress ?? 0)}`}
          {item.rating !== null && sortBadge !== "rating" && (
            <span title={t("card.myRating")}> · ★ {formatScore(item.rating, currentLocale())}</span>
          )}
        </p>
        {barShown && (
          <div className="flex items-center gap-2">
            <XpBar
              value={(item.progress ?? 0) * 100}
              tone={item.progressDone ? "finished" : "primary"}
              label={t("card.progress", {
                name: item.name,
                target: t(`progressTarget.${item.progressGoal}`),
              })}
            />
          </div>
        )}
        <LastNoteLine item={item} />
      </div>
    </Link>
  );
}

export function GameGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {children}
    </div>
  );
}
