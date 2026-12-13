import { and, eq, gte, lte, sql } from "drizzle-orm";
import { addDays } from "../../shared/dates";
import {
  type BacklogForecast,
  type ForecastHistory,
  type ForecastOptions,
  forecastBacklog,
  HABIT_DAYS,
} from "../../shared/forecast";
import { playSessionDays } from "../db/schema";
import { ValidationError } from "../errors";
import type { UserScope } from "./infra/context";
import { listLibrary } from "./library";
import { firstPlayedOn } from "./stats";
import { msg } from "../../shared/i18n";

// Previsão do backlog: o servidor só monta o histórico (minutos por dia e jogo das últimas 8
// semanas); a conta é a função pura de `shared/forecast`, a mesma que a web roda offline.

export function getForecastHistory(scope: UserScope, today: string): ForecastHistory {
  const { db, userId } = scope;
  const from = addDays(today, -HABIT_DAYS);
  const days = db
    .select({
      day: playSessionDays.day,
      gameId: playSessionDays.gameId,
      minutes: sql<number>`sum(${playSessionDays.minutes})`,
    })
    .from(playSessionDays)
    .where(
      and(
        eq(playSessionDays.userId, userId),
        gte(playSessionDays.day, from),
        lte(playSessionDays.day, today),
      ),
    )
    .groupBy(playSessionDays.day, playSessionDays.gameId)
    .orderBy(playSessionDays.day)
    .all();
  return { from, to: today, firstPlayedOn: firstPlayedOn(scope), days };
}

export function getBacklogForecast(scope: UserScope, options: ForecastOptions): BacklogForecast {
  if (options.deadline && options.deadline < options.today) {
    throw new ValidationError(msg("forecast.deadlinePast"));
  }
  return forecastBacklog(listLibrary(scope), getForecastHistory(scope, options.today), options);
}
