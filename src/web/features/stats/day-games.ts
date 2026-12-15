import { type PlaySessionItem, sessionDays } from "@shared/sessions";

// Os jogos de um dia do heatmap: as sessões que tocaram o dia, somadas por jogo. Da sessão que
// atravessou a meia-noite entra só a parte que caiu no dia (como no heatmap).

export interface DayGame {
  gameId: number;
  igdbId: number;
  gameName: string;
  coverImageId: string | null;
  /** Minutos jogados no dia. */
  minutes: number;
  /** Sessões do jogo que tocaram o dia, da primeira para a última. */
  sessions: PlaySessionItem[];
  /** "Onde parei" da última sessão do dia que tem nota. */
  note: string | null;
}

export interface DayGames {
  games: DayGame[];
  totalMinutes: number;
}

const startOf = (s: PlaySessionItem) => s.startedAt ?? s.createdAt;

export function gamesOnDay(sessions: PlaySessionItem[], date: string): DayGames {
  const byGame = new Map<number, DayGame>();
  for (const session of sessions) {
    const minutes = sessionDays(session).find((d) => d.day === date)?.minutes ?? 0;
    if (minutes === 0) continue;
    let game = byGame.get(session.gameId);
    if (!game) {
      game = {
        gameId: session.gameId,
        igdbId: session.igdbId,
        gameName: session.gameName,
        coverImageId: session.coverImageId,
        minutes: 0,
        sessions: [],
        note: null,
      };
      byGame.set(session.gameId, game);
    }
    game.minutes += minutes;
    game.sessions.push(session);
  }

  const games = [...byGame.values()];
  for (const game of games) {
    game.sessions.sort((a, b) => startOf(a).localeCompare(startOf(b)));
    game.note = game.sessions.findLast((s) => s.note)?.note ?? null;
  }
  games.sort((a, b) => b.minutes - a.minutes || a.gameName.localeCompare(b.gameName));
  return { games, totalMinutes: games.reduce((sum, g) => sum + g.minutes, 0) };
}
