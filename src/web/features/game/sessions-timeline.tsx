import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { addDays, DEFAULT_TIME_ZONE, todayIn, zonedParts } from "@shared/dates";
import { isAccountSession } from "@shared/domain";
import { type PlaySessionItem, sessionDays } from "@shared/sessions";
import { ChartIcon, CloseIcon, ListIcon, PencilIcon, TrashIcon } from "@/components/icons";
import { type SegmentedOption, SegmentedToggle } from "@/components/segmented-toggle";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatMinutes } from "@/lib/format";
import { sessionsQuery, useDeleteSession } from "@/features/sessions/queries";
import { cn } from "@/lib/utils";
import { currentLocale } from "@/lib/i18n";
import { useLogSessionDialog } from "@/features/sessions/log-session-dialog-store";
import {
  buildSessionTimeline,
  clockTime,
  DAY_MINUTES,
  type DaySegment,
  type SessionDay,
  type SessionTimelineRow,
} from "./session-days";
import { type SessionsView, useSessionsView } from "./sessions-view-store";

// Aba Sessões do jogo como linha do tempo, em dois jeitos de ver:
// - régua: cada dia é uma faixa de 0h a 24h com as sessões no horário em que aconteceram;
// - feed: os dias numa linha vertical, cada sessão com horário, duração, origem e nota.
// A sessão que passou da meia-noite aparece nos dois dias (o fim de um, o começo do outro).

const TZ = DEFAULT_TIME_ZONE;
/** Linhas (dias e pausas) antes do "Ver mais". */
const ROWS_SHOWN = 21;
const RULER_HOURS = [0, 6, 12, 18, 24];

type GameT = TFunction<"game">;

/** "Timer · PS5": a origem e, quando não é óbvia pela conta, onde jogou. */
function sourceLabel(session: PlaySessionItem, t: GameT) {
  const source = t(`sess.source.${session.source}`);
  return session.platform && !isAccountSession(session.source)
    ? `${source} · ${session.platform}`
    : source;
}

/** "sáb, 28/11" (com o ano quando não é o atual), no idioma do site. */
function dayLabel(day: string, today: string, long = false) {
  const date = new Date(`${day}T12:00:00Z`);
  const intlLocale = currentLocale() === "en" ? "en-US" : "pt-BR";
  const name = new Intl.DateTimeFormat(intlLocale, {
    weekday: long ? "long" : "short",
    timeZone: "UTC",
  })
    .format(date)
    .replace(".", "");
  const weekday = name.charAt(0).toUpperCase() + name.slice(1);
  const [y, m, d] = day.split("-");
  return `${weekday}, ${d}/${m}${y === today.slice(0, 4) ? "" : `/${y}`}`;
}

const localTime = (iso: string) => zonedParts(new Date(iso), TZ).time;

/** "23:50 → 02:00" (horário aproximado nas contas ligadas: "≈"). */
function timeRange(session: PlaySessionItem) {
  if (!session.startedAt || !session.endedAt) return null;
  const approx = isAccountSession(session.source) ? "≈ " : "";
  return `${approx}${localTime(session.startedAt)} → ${localTime(session.endedAt)}`;
}

/** "10min em 28/11 · 2h em 29/11", só para a sessão que passou da meia-noite. */
function splitText(session: PlaySessionItem, t: GameT) {
  if (session.nextDayMinutes === 0) return null;
  return sessionDays(session)
    .map((part) =>
      t("sess.splitPart", {
        time: formatMinutes(part.minutes),
        day: formatDate(part.day).slice(0, 5),
      }),
    )
    .join(" · ");
}

const segmentColor = (session: PlaySessionItem) =>
  isAccountSession(session.source) ? "bg-chart-4" : "bg-chart-2";

/** Histórico de sessões de um jogo, como linha do tempo. */
export function SessionsTimeline({ gameId }: { gameId: number }) {
  const { t } = useTranslation("game");
  const viewOptions = [
    {
      value: "ruler",
      label: t("sess.view.ruler"),
      short: t("sess.view.rulerShort"),
      Icon: ChartIcon,
    },
    { value: "feed", label: t("sess.view.feed"), Icon: ListIcon },
  ] as const satisfies readonly SegmentedOption<SessionsView>[];
  const { data, isPending } = useQuery(sessionsQuery({ gameId }));
  const { view, setView } = useSessionsView();
  const [showAll, setShowAll] = useState(false);
  const rows = useMemo(() => buildSessionTimeline(data ?? [], TZ), [data]);
  const today = todayIn(TZ);

  if (isPending) return <Skeleton className="h-40 w-full" />;
  if (!data?.length) {
    return <p className="text-sm text-muted-foreground">{t("sess.none")}</p>;
  }

  const cut = rows.slice(0, ROWS_SHOWN);
  // Cortada numa pausa, a lista terminaria com "N dias sem jogar" solto.
  if (cut.at(-1)?.kind === "gap") cut.pop();
  const shown = showAll ? rows : cut;
  return (
    <div className="space-y-4">
      <SegmentedToggle
        legend={t("sess.viewLegend")}
        options={viewOptions}
        value={view}
        onChange={setView}
      />
      {view === "ruler" ? (
        <RulerView rows={shown} today={today} />
      ) : (
        <FeedView rows={shown} today={today} />
      )}
      {rows.length > ROWS_SHOWN && (
        <Button variant="outline" size="sm" onClick={() => setShowAll((value) => !value)}>
          {showAll ? t("sess.lessDays") : t("sess.olderDays")}
        </Button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Régua

function RulerView({ rows, today }: { rows: SessionTimelineRow[]; today: string }) {
  const { t } = useTranslation("game");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const selected = useMemo(() => {
    for (const row of rows) {
      if (row.kind !== "day") continue;
      const found =
        row.segments.find((s) => s.session.id === selectedId)?.session ??
        row.untimed.find((s) => s.id === selectedId);
      if (found) return found;
    }
    return null;
  }, [rows, selectedId]);
  const toggle = (id: number) => setSelectedId((current) => (current === id ? null : id));

  return (
    <div className="space-y-4">
      <Card className="gap-2">
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[10rem_1fr] sm:gap-3">
          <span className="max-sm:hidden" />
          <div aria-hidden className="relative h-4 text-xs leading-none text-muted-foreground">
            {RULER_HOURS.map((hour) => (
              <span
                key={hour}
                className={cn(
                  "absolute whitespace-nowrap tabular-nums",
                  hour === 0 ? "" : hour === 24 ? "-translate-x-full" : "-translate-x-1/2",
                )}
                style={{ left: `${(hour / 24) * 100}%` }}
              >
                {hour}h
              </span>
            ))}
          </div>
        </div>

        <ol className="space-y-2 sm:space-y-1">
          {rows.map((row) =>
            row.kind === "gap" ? (
              <GapRow key={`gap-${row.before}`} days={row.days} />
            ) : (
              <li
                key={row.day}
                className="grid grid-cols-1 gap-1 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-3"
              >
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="whitespace-nowrap">{dayLabel(row.day, today)}</span>
                  <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatMinutes(row.minutes)}
                  </span>
                </div>
                <RulerTrack
                  day={row}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  onHover={setHoveredId}
                  onSelect={toggle}
                />
              </li>
            ),
          )}
        </ol>

        <RulerLegend />
      </Card>

      {selected ? (
        <SessionDetail session={selected} today={today} onClose={() => setSelectedId(null)} />
      ) : (
        <p className="text-xs text-muted-foreground">{t("sess.touchHint")}</p>
      )}
    </div>
  );
}

/** Ponta em seta na meia-noite: o pedaço continua no outro dia. */
function segmentClip(segment: DaySegment): CSSProperties | undefined {
  if (segment.intoNextDay) {
    return {
      clipPath: "polygon(0 0, calc(100% - 5px) 0, 100% 50%, calc(100% - 5px) 100%, 0 100%)",
    };
  }
  if (segment.fromPreviousDay) {
    return { clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%, 5px 50%)" };
  }
  return undefined;
}

function RulerTrack({
  day,
  selectedId,
  hoveredId,
  onHover,
  onSelect,
}: {
  day: SessionDay;
  selectedId: number | null;
  hoveredId: number | null;
  onHover: (id: number | null) => void;
  onSelect: (id: number) => void;
}) {
  const { t } = useTranslation("game");
  const untimedMinutes = day.untimed.reduce((sum, s) => sum + s.minutes, 0);
  return (
    <div className="flex items-center gap-2">
      <div
        className="relative h-7 flex-1 bg-muted/40 select-none [-webkit-tap-highlight-color:transparent]"
        onPointerLeave={() => onHover(null)}
      >
        {[3, 6, 9, 12, 15, 18, 21].map((hour) => (
          <span
            key={hour}
            aria-hidden
            className={cn("absolute inset-y-0 w-px", hour % 6 === 0 ? "bg-muted" : "bg-muted/50")}
            style={{ left: `${(hour / 24) * 100}%` }}
          />
        ))}
        {day.segments.map((segment) => {
          const { session } = segment;
          const active = session.id === selectedId || session.id === hoveredId;
          const range = timeRange(session);
          return (
            <button
              key={`${session.id}-${segment.start}`}
              type="button"
              aria-pressed={session.id === selectedId}
              aria-label={`${t("sess.segment", {
                range: range ?? "",
                time: formatMinutes(session.minutes),
              })}${segment.intoNextDay ? t("sess.clipEnd") : ""}${
                segment.fromPreviousDay ? t("sess.clipStart") : ""
              }`}
              title={[range, formatMinutes(session.minutes), splitText(session, t)]
                .filter(Boolean)
                .join(" · ")}
              onPointerEnter={(event) => event.pointerType === "mouse" && onHover(session.id)}
              onClick={() => onSelect(session.id)}
              className="absolute inset-y-1 cursor-pointer p-0"
              style={{
                left: `${(segment.start / DAY_MINUTES) * 100}%`,
                width: `max(4px, ${((segment.end - segment.start) / DAY_MINUTES) * 100}%)`,
              }}
            >
              <span
                className={cn(
                  "block size-full",
                  segmentColor(session),
                  active ? "brightness-125" : "hover:brightness-110",
                )}
                style={segmentClip(segment)}
              />
              {session.id === selectedId && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute -inset-0.5 outline-2 outline-foreground"
                />
              )}
            </button>
          );
        })}
      </div>
      {day.untimed.length > 0 && (
        <button
          type="button"
          onClick={() => onSelect(day.untimed[0]!.id)}
          aria-pressed={day.untimed.some((s) => s.id === selectedId)}
          title={t("sess.untimed")}
          className={cn(
            "h-7 shrink-0 cursor-pointer border-(length:--rule) border-dashed border-muted-foreground/60 px-1.5 text-xs text-muted-foreground tabular-nums hover:text-foreground",
            day.untimed.some((s) => s.id === selectedId) && "border-foreground text-foreground",
          )}
        >
          +{formatMinutes(untimedMinutes)}
        </button>
      )}
    </div>
  );
}

function GapRow({ days }: { days: number }) {
  const { t } = useTranslation("game");
  return (
    <li className="flex items-center gap-3 py-1 text-xs text-muted-foreground">
      <span
        aria-hidden
        className="w-6 border-t-(length:--rule) border-dashed border-muted-foreground/50"
      />
      {t("sess.gap", { count: days })}
      <span
        aria-hidden
        className="flex-1 border-t-(length:--rule) border-dashed border-muted-foreground/50"
      />
    </li>
  );
}

function RulerLegend() {
  const { t } = useTranslation("game");
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs text-muted-foreground">
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="h-2.5 w-4 bg-chart-2" />
        {t("sess.legend.timer")}
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="h-2.5 w-4 bg-chart-4" />
        {t("sess.legend.steam")}
      </li>
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="h-2.5 w-4 bg-chart-2"
          style={{ clipPath: "polygon(0 0, 60% 0, 100% 50%, 60% 100%, 0 100%)" }}
        />
        {t("sess.legend.crossed")}
      </li>
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="h-2.5 w-4 border-(length:--rule) border-dashed border-muted-foreground/60"
        />
        {t("sess.legend.noTime")}
      </li>
    </ul>
  );
}

function SessionDetail({
  session,
  today,
  onClose,
}: {
  session: PlaySessionItem;
  today: string;
  onClose: () => void;
}) {
  const { t } = useTranslation("game");
  const range = timeRange(session);
  const split = splitText(session, t);
  return (
    <Card className="gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-sm">
            <span>{dayLabel(session.playedOn, today, true)}</span>
            {range && <span className="text-muted-foreground tabular-nums"> · {range}</span>}
            {session.nextDayMinutes > 0 && (
              <Badge variant="outline" className="ml-2">
                {t("sess.nextDay")}
              </Badge>
            )}
          </p>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="display-xs tabular-nums">{formatMinutes(session.minutes)}</span>
            <Badge variant="outline">{sourceLabel(session, t)}</Badge>
            {split && <span className="text-xs text-muted-foreground">{split}</span>}
          </p>
        </div>
        <div className="flex shrink-0">
          <SessionActions session={session} />
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={t("sess.closeDetails")}
            onClick={onClose}
          >
            <CloseIcon />
          </Button>
        </div>
      </div>
      {session.note ? (
        <p className="text-sm text-muted-foreground">“{session.note}”</p>
      ) : (
        <p className="text-xs text-muted-foreground">{t("sess.noNote")}</p>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Feed

function FeedView({ rows, today }: { rows: SessionTimelineRow[]; today: string }) {
  const { t } = useTranslation("game");
  /** A barra de duração é relativa à sessão mais longa à vista. */
  const longest = Math.max(
    60,
    ...rows.flatMap((row) =>
      row.kind === "day" ? [...row.segments, ...row.untimed].map(minutesOf) : [],
    ),
  );

  return (
    <ol className="relative space-y-4 pl-6">
      <span
        aria-hidden
        className="absolute inset-y-1 left-[5px] border-l-(length:--rule) border-dashed border-muted-foreground/50"
      />
      {rows.map((row) =>
        row.kind === "gap" ? (
          <li key={`gap-${row.before}`} className="relative text-xs text-muted-foreground">
            <span
              aria-hidden
              className="absolute top-1/2 -left-6 h-px w-3 -translate-y-1/2 bg-muted-foreground/50"
            />
            {t("sess.gap", { count: row.days })}
          </li>
        ) : (
          <FeedDay key={row.day} day={row} today={today} longest={longest} />
        ),
      )}
    </ol>
  );
}

const minutesOf = (item: DaySegment | PlaySessionItem) =>
  ("session" in item ? item.session : item).minutes;

type FeedEntry =
  | { kind: "session"; session: PlaySessionItem; at: number }
  | { kind: "continuation"; segment: DaySegment; at: number };

function FeedDay({ day, today, longest }: { day: SessionDay; today: string; longest: number }) {
  const { t } = useTranslation("game");
  // Do mais tarde ao mais cedo, como os dias; as sem horário no fim.
  const entries: FeedEntry[] = [
    ...day.segments.map((segment): FeedEntry =>
      segment.fromPreviousDay
        ? { kind: "continuation", segment, at: segment.start }
        : { kind: "session", session: segment.session, at: segment.start },
    ),
    ...day.untimed.map((session): FeedEntry => ({ kind: "session", session, at: -1 })),
  ].toSorted((a, b) => b.at - a.at);

  return (
    <li className="relative space-y-2">
      <span
        aria-hidden
        className="absolute top-1.5 -left-6 size-3 bg-primary ring-2 ring-background"
      />
      <h3 className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="display-xs">{dayLabel(day.day, today, true)}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {t("sess.perDay", { time: formatMinutes(day.minutes) })}
        </span>
      </h3>
      <ul className="space-y-2">
        {entries.map((entry) =>
          entry.kind === "continuation" ? (
            <ContinuationEntry key={`c-${entry.segment.session.id}`} segment={entry.segment} />
          ) : (
            <SessionEntry key={entry.session.id} session={entry.session} longest={longest} />
          ),
        )}
      </ul>
    </li>
  );
}

function SessionEntry({ session, longest }: { session: PlaySessionItem; longest: number }) {
  const { t } = useTranslation("game");
  const range = timeRange(session);
  const split = splitText(session, t);
  return (
    <li className="frame-space bg-card p-3 pixel-frame">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="tabular-nums">{range ?? t("sess.noTime")}</span>
            {session.nextDayMinutes > 0 && <Badge variant="outline">{t("sess.nextDay")}</Badge>}
            <Badge variant="outline">{sourceLabel(session, t)}</Badge>
          </p>
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "h-2.5",
                session.startedAt ? segmentColor(session) : "bg-muted-foreground/50",
              )}
              style={{ width: `max(4px, ${(session.minutes / longest) * 60}%)` }}
            />
            <span className="text-xs tabular-nums">{formatMinutes(session.minutes)}</span>
          </div>
          {split && <p className="text-xs text-muted-foreground">{split}</p>}
          {session.note && <p className="text-sm text-muted-foreground">“{session.note}”</p>}
        </div>
        <SessionActions session={session} />
      </div>
    </li>
  );
}

/** O começo do dia de uma sessão que veio da véspera: só o lembrete, as ações ficam na original. */
function ContinuationEntry({ segment }: { segment: DaySegment }) {
  const { t } = useTranslation("game");
  const { session } = segment;
  return (
    <li className="flex items-center gap-2 border-l-(length:--rule) border-dashed border-muted-foreground/60 py-1 pl-3 text-xs text-muted-foreground">
      <span className="tabular-nums">
        {clockTime(segment.start)}–{clockTime(segment.end)}
      </span>
      <span>
        {t("sess.continuation", {
          time: formatMinutes(segment.end - segment.start),
          date: formatDate(session.playedOn).slice(0, 5),
        })}
      </span>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Ações

function SessionActions({ session }: { session: PlaySessionItem }) {
  const { t } = useTranslation("game");
  const openEdit = useLogSessionDialog((s) => s.openEdit);
  const remove = useDeleteSession();
  const day = formatDate(session.playedOn);

  return (
    <div className="flex shrink-0 justify-end">
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        aria-label={t("sess.editOf", { day })}
        onClick={() => openEdit(session)}
      >
        <PencilIcon />
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground hover:text-destructive"
            aria-label={t("sess.deleteOf", { day })}
          >
            <TrashIcon />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("sess.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("sess.deleteBody", {
                time: formatMinutes(session.minutes),
                day,
                next:
                  session.nextDayMinutes > 0
                    ? t("sess.passingTo", { date: formatDate(addDays(session.playedOn, 1)) })
                    : "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("meu.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove.mutate(session.id)}>
              {t("sess.deleteButton")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
