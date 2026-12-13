import { Link } from "@tanstack/react-router";
import { type PointerEvent, type ReactNode, useRef, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { BacklogForecast, ForecastGame, ForecastStatus } from "@shared/forecast";
import { type LibraryItem, sortQueue } from "@shared/library";
import { GameCover } from "@/components/game-cover";
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, GripIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { formatLongDate, formatMinutes } from "@/lib/format";
import { useReorderQueue } from "@/features/library/queries";
import { cn } from "@/lib/utils";

// Os jogos da previsão: os em andamento, a fila de Próximos (arrastável: a ordem decide quem
// entra quando um termina) e, se escolhidos, os pausados. Cada um pode sair da conta.

/** O estado de um jogo na previsão. */
type GameState =
  | { kind: "counted"; game: ForecastGame }
  | { kind: "unknown" }
  | { kind: "excluded" }
  | { kind: "done" }
  /** O status do jogo está desligado nos filtros. */
  | { kind: "off" };

interface ForecastGamesProps {
  items: LibraryItem[];
  forecast: BacklogForecast;
  /** Os status na conta (os outros aparecem, mas fora dela). */
  statuses: readonly ForecastStatus[];
  onToggleExclude: (gameId: number) => void;
}

type LibT = TFunction<"library">;

export function ForecastGames({ items, forecast, statuses, onToggleExclude }: ForecastGamesProps) {
  const { t } = useTranslation("library");
  const counts = (status: ForecastStatus) => statuses.includes(status);
  const states = new Map<number, GameState>([
    ...forecast.games.map((game) => [game.gameId, { kind: "counted", game }] as const),
    ...forecast.unknown.map((g) => [g.gameId, { kind: "unknown" }] as const),
    ...forecast.excluded.map((g) => [g.gameId, { kind: "excluded" }] as const),
  ]);
  const stateOf = (item: LibraryItem): GameState =>
    counts(item.status as ForecastStatus)
      ? (states.get(item.gameId) ?? { kind: "done" })
      : { kind: "off" };
  // Na ordem da previsão (o mais jogado primeiro); os sem conta, depois.
  const order = new Map(
    [...forecast.games, ...forecast.unknown, ...forecast.excluded].map((g, i) => [g.gameId, i]),
  );
  const byForecast = (status: LibraryItem["status"]) =>
    items
      .filter((i) => i.status === status && order.has(i.gameId))
      .toSorted((a, b) => order.get(a.gameId)! - order.get(b.gameId)!);

  // Jogando desligado: os jogos continuam na tela, do jogado mais recentemente ao mais antigo.
  const playing = counts("playing")
    ? byForecast("playing")
    : items
        .filter((i) => i.status === "playing")
        .toSorted((a, b) => (b.lastPlayedOn ?? "").localeCompare(a.lastPlayedOn ?? ""));
  const paused = counts("paused") ? byForecast("paused") : [];
  const offHint = t("fc.offHint");
  const queue = sortQueue(items);
  const row = (item: LibraryItem) => (
    <GameRowContent
      item={item}
      state={stateOf(item)}
      today={forecast.today}
      onToggleExclude={onToggleExclude}
    />
  );

  return (
    <div className="space-y-8">
      <GameSection
        title={t("fc.sec.playing")}
        hint={counts("playing") ? undefined : offHint}
        empty={t("fc.emptyPlaying")}
      >
        {playing.length > 0 && (
          <ol className="space-y-2">
            {playing.map((item) => (
              <li key={item.gameId} className="flex items-center gap-3 p-2">
                {row(item)}
              </li>
            ))}
          </ol>
        )}
      </GameSection>

      <GameSection
        title={t("fc.sec.queue")}
        hint={(counts("backlog") ? "" : `${offHint} `) + t("fc.queueHint")}
        empty={t("fc.emptyQueue")}
      >
        {queue.length > 0 && <QueueList queue={queue} renderRow={row} />}
      </GameSection>

      {counts("paused") && (
        <GameSection
          title={t("fc.sec.paused")}
          hint={t("fc.pausedHint")}
          empty={t("fc.emptyPaused")}
        >
          {paused.length > 0 && (
            <ol className="space-y-2">
              {paused.map((item) => (
                <li key={item.gameId} className="flex items-center gap-3 p-2">
                  {row(item)}
                </li>
              ))}
            </ol>
          )}
        </GameSection>
      )}
    </div>
  );
}

function GameSection({
  title,
  hint,
  empty,
  children,
}: {
  title: string;
  hint?: string;
  empty: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="display-md">{title}</h2>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children || <p className="text-muted-foreground">{empty}</p>}
    </section>
  );
}

/** O espaço entre as linhas da fila (px): space-y-2. */
const ROW_GAP = 8;

/**
 * A fila arrastável. A ordem local muda durante o arraste e vai para o servidor ao soltar; os
 * botões ↑/↓ fazem o mesmo pelo teclado.
 */
function QueueList({
  queue,
  renderRow,
}: {
  queue: LibraryItem[];
  renderRow: (item: LibraryItem) => ReactNode;
}) {
  const reorder = useReorderQueue();
  const serverOrder = queue.map((i) => i.gameId);
  const [dragging, setDragging] = useState<number[] | null>(null);
  const order = dragging ?? serverOrder;
  // O soltar lê a ordem mais recente (o último movimento pode não ter renderizado).
  const latest = useRef<number[] | null>(null);
  // O arraste em curso: a linha, onde o ponteiro estava quando ela saiu do lugar e o deslocamento.
  const [drag, setDrag] = useState<{ id: number; offset: number } | null>(null);
  const grab = useRef({ startY: 0 });
  const rows = useRef(new Map<number, HTMLElement>());
  const byId = new Map(queue.map((i) => [i.gameId, i]));

  const save = (next: number[]) => {
    if (next.join() === serverOrder.join()) {
      setDragging(null);
      return;
    }
    reorder.mutate(next, { onSettled: () => setDragging(null) });
  };
  const move = (index: number, delta: number) => {
    const next = [...order];
    const [id] = next.splice(index, 1);
    next.splice(index + delta, 0, id!);
    setDragging(next);
    save(next);
  };

  const start = (id: number, e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current.startY = e.clientY;
    latest.current = null;
    setDrag({ id, offset: 0 });
  };
  const track = (id: number, e: PointerEvent) => {
    if (drag?.id !== id) return;
    let offset = e.clientY - grab.current.startY;
    const current = latest.current ?? order;
    const index = current.indexOf(id);
    // Passou do meio do vizinho: troca de lugar. A linha andou no layout, então o ponto de
    // partida anda junto e o deslocamento continua a seguir o ponteiro.
    const neighbor = current[index + (offset > 0 ? 1 : -1)];
    const el = neighbor === undefined ? undefined : rows.current.get(neighbor);
    if (neighbor !== undefined && el) {
      const step = el.offsetHeight + ROW_GAP;
      if (Math.abs(offset) > step / 2) {
        const direction = offset > 0 ? 1 : -1;
        const next = [...current];
        next.splice(index, 1);
        next.splice(index + direction, 0, id);
        latest.current = next;
        setDragging(next);
        grab.current.startY += direction * step;
        offset -= direction * step;
      }
    }
    setDrag({ id, offset });
  };
  const drop = (id: number) => {
    if (drag?.id !== id) return;
    const next = latest.current;
    latest.current = null;
    setDrag(null);
    if (next) save(next);
  };

  return (
    <ol className="space-y-2">
      {order.map((gameId, index) => {
        const item = byId.get(gameId);
        if (!item) return null;
        return (
          <QueueRow
            key={gameId}
            rowRef={(el) => {
              if (el) rows.current.set(gameId, el);
              else rows.current.delete(gameId);
            }}
            rank={index + 1}
            name={item.name}
            first={index === 0}
            last={index === order.length - 1}
            offset={drag?.id === gameId ? drag.offset : null}
            onMove={(delta) => move(index, delta)}
            onGrab={(e) => start(gameId, e)}
            onDrag={(e) => track(gameId, e)}
            onDrop={() => drop(gameId)}
          >
            {renderRow(item)}
          </QueueRow>
        );
      })}
    </ol>
  );
}

function QueueRow({
  rowRef,
  rank,
  name,
  first,
  last,
  offset,
  onMove,
  onGrab,
  onDrag,
  onDrop,
  children,
}: {
  rowRef: (el: HTMLLIElement | null) => void;
  rank: number;
  name: string;
  first: boolean;
  last: boolean;
  /** O deslocamento vertical enquanto a linha é arrastada (null: parada). */
  offset: number | null;
  onMove: (delta: number) => void;
  onGrab: (e: PointerEvent) => void;
  onDrag: (e: PointerEvent) => void;
  onDrop: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation("library");
  return (
    <li
      ref={rowRef}
      className="relative flex items-center gap-2 bg-background p-2"
      style={
        offset === null
          ? undefined
          : { transform: `translateY(${offset}px) scale(1.02)`, zIndex: 10 }
      }
    >
      <button
        type="button"
        aria-label={t("fc.dragAria", { name })}
        className="flex h-11 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground hover:text-foreground active:cursor-grabbing"
        onPointerDown={onGrab}
        onPointerMove={onDrag}
        onPointerUp={onDrop}
        onPointerCancel={onDrop}
        tabIndex={-1}
      >
        <GripIcon />
      </button>
      <span className="w-6 shrink-0 text-center display-xs text-muted-foreground tabular-nums">
        {rank}
      </span>
      {children}
      <div className="flex shrink-0 flex-col">
        <button
          type="button"
          aria-label={t("fc.upAria", { name })}
          disabled={first}
          onClick={() => onMove(-1)}
          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          <ArrowUpIcon className="size-3" />
        </button>
        <button
          type="button"
          aria-label={t("fc.downAria", { name })}
          disabled={last}
          onClick={() => onMove(1)}
          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          <ArrowDownIcon className="size-3" />
        </button>
      </div>
    </li>
  );
}

function GameRowContent({
  item,
  state,
  today,
  onToggleExclude,
}: {
  item: LibraryItem;
  state: GameState;
  today: string;
  onToggleExclude: (gameId: number) => void;
}) {
  const { t } = useTranslation("library");
  const muted = state.kind !== "counted";
  return (
    <>
      <Link
        to="/game/$igdbId"
        params={{ igdbId: item.igdbId }}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-3 hover:bg-accent",
          muted && "opacity-60",
        )}
        draggable={false}
      >
        <GameCover
          name={item.name}
          imageId={item.coverImageId}
          size="thumb"
          className="w-10 shrink-0"
        />
        <div className="min-w-0">
          <p className="truncate">{item.name}</p>
          <p className="text-xs text-muted-foreground">{describe(state, today, t)}</p>
        </div>
      </Link>
      {(state.kind === "counted" || state.kind === "excluded") && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="shrink-0 max-sm:size-9 max-sm:px-0"
          aria-pressed={state.kind === "excluded"}
          onClick={() => onToggleExclude(item.gameId)}
        >
          {state.kind === "excluded" ? (
            <PlusIcon className="sm:hidden" />
          ) : (
            <CloseIcon className="sm:hidden" />
          )}
          {/* No celular, só o ícone: o texto fica para leitores de tela. */}
          <span className="max-sm:sr-only">
            {state.kind === "excluded" ? t("fc.backToAccount") : t("fc.removeFromAccount")}
          </span>
        </Button>
      )}
    </>
  );
}

function describe(state: GameState, today: string, t: LibT): string {
  switch (state.kind) {
    case "unknown":
      return t("fc.unknown");
    case "excluded":
    case "off":
      return t("fc.outOfAccount");
    case "done":
      return t("fc.goalDone");
    case "counted": {
      const { game } = state;
      const left = game.overtime
        ? t("fc.overtime", { time: formatMinutes(Math.round(game.remainingMinutes)) })
        : t("fc.leftTime", {
            time:
              formatMinutes(Math.round(game.remainingMinutes)) +
              (game.source === "hours" ? t("fc.ofYourGoal") : ""),
          });
      const on = (date: string) =>
        date === today ? t("fc.today") : t("fc.onDate", { date: formatLongDate(date, today) });
      const when = game.finishOn
        ? (game.startOn && game.startOn !== today
            ? t("fc.startsOn", { when: on(game.startOn) })
            : "") + t("fc.endsOn", { when: on(game.finishOn) })
        : t("fc.noDate");
      return t("fc.counted", { left, when });
    }
  }
}
