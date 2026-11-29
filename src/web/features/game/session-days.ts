import { addDays, diffInDays, zonedParts } from "@shared/dates";
import { type PlaySessionItem, sessionDays } from "@shared/sessions";

// As sessões de um jogo arrumadas por dia, para a linha do tempo da aba Sessões. Uma sessão que
// passou da meia-noite vira dois pedaços: o fim do dia em que começou e o começo do seguinte.

export const DAY_MINUTES = 24 * 60;

/** O pedaço de uma sessão com horário dentro de um dia, em minutos desde a meia-noite local. */
export interface DaySegment {
  session: PlaySessionItem;
  start: number;
  end: number;
  /** Começou na véspera (este é o pedaço depois da meia-noite). */
  fromPreviousDay: boolean;
  /** Continua no dia seguinte (este é o pedaço até a meia-noite). */
  intoNextDay: boolean;
}

export interface SessionDay {
  kind: "day";
  day: string;
  /** Minutos jogados no dia: a parte de cada sessão que caiu nele. */
  minutes: number;
  /** Pedaços com horário, do mais cedo ao mais tarde. */
  segments: DaySegment[];
  /** Sessões sem horário (registradas à mão ou pela IA). */
  untimed: PlaySessionItem[];
}

export interface SessionGap {
  kind: "gap";
  /** Dias seguidos sem sessão entre dois dias jogados. */
  days: number;
  /** O dia jogado logo depois da pausa (serve de chave). */
  before: string;
}

export type SessionTimelineRow = SessionDay | SessionGap;

const minuteOfDay = (instant: Date, timeZone: string) => {
  const [hour, minute] = zonedParts(instant, timeZone).time.split(":").map(Number) as [
    number,
    number,
  ];
  return hour * 60 + minute;
};

/** Os dias jogados, do mais recente ao mais antigo, com as pausas entre eles. */
export function buildSessionTimeline(
  sessions: PlaySessionItem[],
  timeZone: string,
): SessionTimelineRow[] {
  const days = new Map<string, SessionDay>();
  const dayOf = (day: string) => {
    let entry = days.get(day);
    if (!entry) {
      entry = { kind: "day", day, minutes: 0, segments: [], untimed: [] };
      days.set(day, entry);
    }
    return entry;
  };

  for (const session of sessions) {
    for (const part of sessionDays(session)) dayOf(part.day).minutes += part.minutes;

    if (!session.startedAt) {
      dayOf(session.playedOn).untimed.push(session);
      continue;
    }
    const start = minuteOfDay(new Date(session.startedAt), timeZone);
    if (session.nextDayMinutes > 0) {
      const before = session.minutes - session.nextDayMinutes;
      if (before > 0) {
        dayOf(session.playedOn).segments.push({
          session,
          start,
          end: DAY_MINUTES,
          fromPreviousDay: false,
          intoNextDay: true,
        });
      }
      dayOf(addDays(session.playedOn, 1)).segments.push({
        session,
        start: 0,
        end: Math.min(session.nextDayMinutes, DAY_MINUTES),
        fromPreviousDay: before > 0,
        intoNextDay: false,
      });
    } else {
      dayOf(session.playedOn).segments.push({
        session,
        start,
        end: Math.min(start + session.minutes, DAY_MINUTES),
        fromPreviousDay: false,
        intoNextDay: false,
      });
    }
  }

  const sorted = [...days.values()].toSorted((a, b) => b.day.localeCompare(a.day));
  const rows: SessionTimelineRow[] = [];
  for (const [i, day] of sorted.entries()) {
    day.segments.sort((a, b) => a.start - b.start || a.end - b.end);
    const newer = sorted[i - 1];
    const gap = newer ? diffInDays(day.day, newer.day) - 1 : 0;
    if (gap > 0 && newer) rows.push({ kind: "gap", days: gap, before: newer.day });
    rows.push(day);
  }
  return rows;
}

/** "HH:MM" de um minuto do dia (1440 = "24:00"). */
export function clockTime(minute: number): string {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
