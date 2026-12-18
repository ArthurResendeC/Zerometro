import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { DEFAULT_TIME_ZONE, zonedParts } from "@shared/dates";
import { isAccountSession } from "@shared/domain";
import type { PlaySessionItem } from "@shared/sessions";
import { GameCover } from "@/components/game-cover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { sessionsQuery } from "@/features/sessions/queries";
import { formatMinutes, formatPercent } from "@/lib/format";
import { dayText } from "./activity-heatmap";
import { type DayGame, gamesOnDay } from "./day-games";

// Modal de um dia do heatmap: os jogos daquele dia com capa, tempo e a fatia de cada um.

/** Uma cor por jogo na barra do dia (tokens, para claro e escuro). */
const GAME_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];
const colorOf = (index: number) => GAME_COLORS[index % GAME_COLORS.length] ?? "var(--chart-1)";

const localTime = (iso: string) => zonedParts(new Date(iso), DEFAULT_TIME_ZONE).time;

/** "21:10 → 23:40" (≈ nas contas ligadas); null em registro manual. */
function timeRange(session: PlaySessionItem) {
  if (!session.startedAt || !session.endedAt) return null;
  const approx = isAccountSession(session.source) ? "≈ " : "";
  return `${approx}${localTime(session.startedAt)} → ${localTime(session.endedAt)}`;
}

interface DayGamesDialogProps {
  /** O dia aberto (YYYY-MM-DD); null fecha. */
  date: string | null;
  onClose: () => void;
}

export function DayGamesDialog({ date, onClose }: DayGamesDialogProps) {
  return (
    <Dialog open={date !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[680px]">
        {date && <DayGamesBody date={date} />}
      </DialogContent>
    </Dialog>
  );
}

function DayGamesBody({ date }: { date: string }) {
  const { t } = useTranslation("library");
  const { data, isPending, isError } = useQuery(sessionsQuery({ from: date, to: date }));
  const day = data ? gamesOnDay(data, date) : null;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="first-letter:uppercase">{dayText(date)}</DialogTitle>
        <DialogDescription>
          {day && day.games.length > 0
            ? t("st.day.summary", {
                count: day.games.length,
                time: formatMinutes(day.totalMinutes),
              })
            : isPending
              ? " "
              : t("st.heat.notPlayed")}
        </DialogDescription>
      </DialogHeader>

      {isPending ? (
        <div className="grid gap-3">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : isError ? (
        <p className="text-muted-foreground">{t("st.day.loadFailed")}</p>
      ) : day && day.games.length > 0 ? (
        <>
          <ShareBar games={day.games} total={day.totalMinutes} />
          {/* minmax(0, 1fr): o nome truncado não alarga a coluna (e o modal) até caber inteiro. */}
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
            {day.games.map((game, index) => (
              <li key={game.gameId}>
                <GameRow game={game} total={day.totalMinutes} color={colorOf(index)} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-muted-foreground">{t("st.day.empty")}</p>
      )}
    </>
  );
}

/** Barra do dia inteiro, com a fatia de cada jogo na cor dele. */
function ShareBar({ games, total }: { games: DayGame[]; total: number }) {
  return (
    <div aria-hidden className="flex h-3 w-full gap-0.5">
      {games.map((game, index) => (
        <span
          key={game.gameId}
          className="h-full"
          style={{ flexGrow: game.minutes / total, background: colorOf(index) }}
        />
      ))}
    </div>
  );
}

function GameRow({ game, total, color }: { game: DayGame; total: number; color: string }) {
  const { t } = useTranslation("library");
  const ranges = game.sessions.flatMap((session) => {
    const range = timeRange(session);
    return range ? [{ id: session.id, range }] : [];
  });
  return (
    <Link
      to="/game/$igdbId"
      params={{ igdbId: game.igdbId }}
      className="group flex gap-4 p-2 hover:bg-accent focus-visible:bg-accent"
    >
      <div className="w-16 shrink-0 sm:w-20">
        <GameCover name={game.gameName} imageId={game.coverImageId} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate font-medium group-hover:underline">{game.gameName}</p>
          <p className="shrink-0 display-xs tabular-nums">{formatMinutes(game.minutes)}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 bg-muted">
            <div
              className="h-full"
              style={{ width: `${(game.minutes / total) * 100}%`, background: color }}
            />
          </div>
          <span className="w-10 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
            {formatPercent(game.minutes / total)}
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          <p>{t("st.day.sessions", { count: game.sessions.length })}</p>
          {/* Um horário por item, quebrando entre eles (nunca no meio de um): com muitas sessões
              no dia, a lista desce em linhas em vez de passar da largura do modal. */}
          {ranges.length > 0 && (
            <ul className="mt-0.5 flex flex-wrap gap-x-3 tabular-nums">
              {ranges.map(({ id, range }) => (
                <li key={id} className="whitespace-nowrap">
                  {range}
                </li>
              ))}
            </ul>
          )}
        </div>
        {game.note && (
          <p className="line-clamp-2 text-xs text-muted-foreground italic">“{game.note}”</p>
        )}
      </div>
    </Link>
  );
}
