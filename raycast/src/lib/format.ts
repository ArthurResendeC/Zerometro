import { serverUrl } from "../api/client";
import type { StopTimerResult, TimerState } from "../api/types";

/** 45 → "45min", 72 → "1h12", 120 → "2h". */
export function formatMinutes(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h${String(rest).padStart(2, "0")}` : `${h}h`;
}

/**
 * Minutos desde o início do timer. A diferença entre o relógio do servidor e o daqui é medida
 * quando o estado chegou (`fetchedAt`), para o tempo não sair torto se um dos dois estiver adiantado.
 */
export function elapsedMinutes(state: TimerState, fetchedAt: number, now = Date.now()): number {
  if (!state.active) return 0;
  const serverNow = Date.parse(state.now) + (now - fetchedAt);
  return (serverNow - Date.parse(state.active.startedAt)) / 60_000;
}

/** Frase curta para o HUD depois de parar o timer. */
export function stoppedMessage(result: StopTimerResult): string {
  if (result.discarded) return `${result.gameName}: menos de 1 min, sessão descartada`;
  const { session, dayTotalMinutes, streak } = result;
  const parts = [`${session.gameName} · ${formatMinutes(session.minutes)} registrados`];
  parts.push(`hoje ${formatMinutes(dayTotalMinutes)}`);
  if (streak.current > streak.before) parts.push(`ofensiva ${streak.current} 🔥`);
  return parts.join(" · ");
}

export function coverUrl(imageId: string | null): string | undefined {
  return imageId ? `https://images.igdb.com/igdb/image/upload/t_cover_small/${imageId}.jpg` : undefined;
}

export function gameUrl(igdbId: number): string {
  return `${serverUrl()}/jogo/${igdbId}`;
}
