import { and, desc, eq, sql } from "drizzle-orm";
import { msg } from "../../shared/i18n";
import { latestRecapYear, type YearAward, type YearAwardInput } from "../../shared/year-recap";
import { games, yearAwards } from "../db/schema";
import { ValidationError } from "../errors";
import { logActivity } from "./activity";
import type { ServiceContext, UserScope } from "./infra/context";
import { yearCandidates } from "./year-recap";

// O jogo do ano que cada um elegeu no mata-mata da retrospectiva. Um por ano; votar de novo troca.

const columns = {
  year: yearAwards.year,
  gameId: games.id,
  igdbId: games.igdbId,
  name: games.name,
  coverImageId: games.coverImageId,
};

/** Os jogos do ano de quem pede, do ano mais recente ao mais antigo. */
export function listYearAwards({ db, userId }: UserScope): YearAward[] {
  return db
    .select(columns)
    .from(yearAwards)
    .innerJoin(games, eq(games.id, yearAwards.gameId))
    .where(eq(yearAwards.userId, userId))
    .orderBy(desc(yearAwards.year))
    .all();
}

export function getYearAward({ db, userId }: UserScope, year: number): YearAward | null {
  return (
    db
      .select(columns)
      .from(yearAwards)
      .innerJoin(games, eq(games.id, yearAwards.gameId))
      .where(and(eq(yearAwards.userId, userId), eq(yearAwards.year, year)))
      .get() ?? null
  );
}

/** Os anos em que o jogo foi o jogo do ano de quem pede (o selo na página do jogo). */
export function yearsAwarded({ db, userId }: UserScope, gameId: number): number[] {
  return db
    .select({ year: yearAwards.year })
    .from(yearAwards)
    .where(and(eq(yearAwards.userId, userId), eq(yearAwards.gameId, gameId)))
    .orderBy(desc(yearAwards.year))
    .all()
    .map((r) => r.year);
}

/** Elege (ou troca) o jogo do ano: só um dos candidatos de um ano com a retrospectiva aberta. */
export function setYearAward(ctx: ServiceContext, { year, gameId }: YearAwardInput): YearAward {
  if (year > latestRecapYear(ctx.today)) {
    throw new ValidationError(msg("yearAward.notOpen", { year }));
  }
  const candidate = yearCandidates(ctx, year).find((c) => c.gameId === gameId);
  if (!candidate) throw new ValidationError(msg("yearAward.notCandidate", { year }));

  ctx.db.transaction((tx) => {
    tx.insert(yearAwards)
      .values({ userId: ctx.userId, year, gameId })
      .onConflictDoUpdate({
        target: [yearAwards.userId, yearAwards.year],
        set: { gameId, updatedAt: sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` },
      })
      .run();
    logActivity(tx, ctx, "yearAward.set", { year, gameId, name: candidate.name });
  });
  return getYearAward(ctx, year)!;
}

/** Desfaz o voto do ano (para votar de novo). Sem voto, não faz nada. */
export function clearYearAward(ctx: ServiceContext, year: number): void {
  const current = getYearAward(ctx, year);
  if (!current) return;
  ctx.db.transaction((tx) => {
    tx.delete(yearAwards)
      .where(and(eq(yearAwards.userId, ctx.userId), eq(yearAwards.year, year)))
      .run();
    logActivity(tx, ctx, "yearAward.clear", { year, gameId: current.gameId, name: current.name });
  });
}
