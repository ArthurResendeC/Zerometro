import { roundScore } from "../../shared/ratings";
import { and, eq, inArray } from "drizzle-orm";
import { type LibraryItem, platformLabel } from "../../shared/library";
import {
  type GamerProfile,
  PROFILE_ROW_GAMES,
  type ProfileRow,
  sortProfileRows,
} from "../../shared/profile";
import { companies, gameCompanies, gameSeries, series } from "../db/schema";
import type { UserScope } from "./infra/context";
import { listLibrary } from "./library";
import { getPersonality, type PersonalityOptions } from "./personality";
import { getCriteriaAverages } from "./ratings";

// Perfil de gamer: rankings de devs, franquias, gêneros… a partir da biblioteca. Usa o total de
// cada jogo da biblioteca (sessões + tempo de antes, ou a Steam), sem recorte de período.

interface Tag {
  key: string;
  name: string;
}

/**
 * O perfil completo, cada ranking já ordenado por horas. `today` e o fuso servem ao ritmo da
 * personalidade; `hidden` tira dela o que um amigo não compartilha.
 */
export function getProfile(scope: UserScope, options: PersonalityOptions): GamerProfile {
  const library = listLibrary(scope);
  const items = library.filter(counts);
  const gameIds = items.map((i) => i.gameId);
  const developers = developerCredits(scope, gameIds);
  const franchises = franchiseMemberships(scope, gameIds);

  return {
    gamesCounted: items.length,
    totalMinutes: items.reduce((sum, i) => sum + i.minutesPlayed, 0),
    developers: rank(items, (i) => developers.get(i.gameId) ?? []),
    franchises: rank(items, (i) => franchises.get(i.gameId) ?? [], { mergeSameGames: true }),
    genres: rank(items, (i) => tags(i.genres)),
    gameModes: rank(items, (i) => tags(i.gameModes)),
    // "Switch (emulado no PC)" fica separado do Switch de verdade.
    platforms: rank(items, (i) => {
      const label = platformLabel(i, options.locale);
      return tags(label ? [label] : []);
    }),
    // Todas as avaliações com critérios (mesmo de jogos ainda sem tempo registrado).
    criteria: getCriteriaAverages(scope),
    personality: getPersonality(scope, library, options),
  };
}

/** Tags que já são nomes (gêneros, modos…): a chave é o próprio nome. */
function tags(values: string[]): Tag[] {
  return values.map((v) => ({ key: v, name: v }));
}

/** Entra no perfil quem já foi jogado ou zerado (desejos e próximos intocados ficam de fora). */
function counts(item: LibraryItem): boolean {
  return item.minutesPlayed > 0 || isFinished(item);
}

function isFinished(item: LibraryItem): boolean {
  return item.completion !== null || item.status === "finished";
}

/**
 * Uma linha por tag. Com `mergeSameGames`, linhas com exatamente os mesmos jogos viram uma só (o
 * IGDB aninha franquias) e os nomes se juntam, do mais curto ao mais longo: o nome não diz qual é
 * a mais ampla ("Persona · Megami Tensei · Shin Megami Tensei").
 */
function rank(
  items: LibraryItem[],
  tagsOf: (item: LibraryItem) => Tag[],
  { mergeSameGames = false } = {},
): ProfileRow[] {
  const groups = new Map<string, { name: string; items: LibraryItem[] }>();
  for (const item of items) {
    // Um jogo conta uma vez por linha, mesmo se a fonte repetir a tag.
    for (const tag of new Map(tagsOf(item).map((t) => [t.key, t])).values()) {
      const group = groups.get(tag.key) ?? { name: tag.name, items: [] };
      group.items.push(item);
      groups.set(tag.key, group);
    }
  }
  let entries = [...groups].map(([key, group]) => ({ key, name: group.name, items: group.items }));
  if (mergeSameGames) {
    const bySet = Map.groupBy(entries, (e) => e.items.map((i) => i.gameId).join(","));
    entries = [...bySet.values()].map((same) => {
      const sorted = same.toSorted((a, b) => a.name.length - b.name.length);
      const first = sorted[0]!;
      return { key: first.key, name: sorted.map((e) => e.name).join(" · "), items: first.items };
    });
  }
  const rows = entries.map(({ key, name, items: members }) => toRow(key, name, members));
  return sortProfileRows(rows, "minutes").concat(rows.filter((r) => r.minutes === 0));
}

function toRow(key: string, name: string, members: LibraryItem[]): ProfileRow {
  const ratings = members.flatMap((m) => (m.rating === null ? [] : [m.rating]));
  const avg = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  return {
    key,
    name,
    minutes: members.reduce((sum, m) => sum + m.minutesPlayed, 0),
    games: members.length,
    finished: members.filter(isFinished).length,
    avgRating: avg === null ? null : roundScore(avg),
    ratedGames: ratings.length,
    topGames: members
      .toSorted((a, b) => b.minutesPlayed - a.minutesPlayed)
      .slice(0, PROFILE_ROW_GAMES)
      .map(({ gameId, igdbId, name: gameName, coverImageId }) => ({
        gameId,
        igdbId,
        name: gameName,
        coverImageId,
      })),
  };
}

/**
 * As desenvolvedoras de cada jogo (as publishers não entram no perfil). Uma subsidiária creditada
 * junto com a mãe no mesmo jogo não conta: o IGDB credita o Genshin à miHoYo, à HoYoverse e à
 * Cognosphere (as duas últimas filhas da primeira), e seriam três linhas para o mesmo jogo.
 */
function developerCredits({ db }: UserScope, gameIds: number[]) {
  const byGame = new Map<number, Tag[]>();
  if (gameIds.length === 0) return byGame;
  const rows = db
    .select({
      gameId: gameCompanies.gameId,
      igdbId: companies.igdbId,
      name: companies.name,
      parentIgdbId: companies.parentIgdbId,
    })
    .from(gameCompanies)
    .innerJoin(companies, eq(companies.id, gameCompanies.companyId))
    .where(and(inArray(gameCompanies.gameId, gameIds), eq(gameCompanies.developer, true)))
    .all();
  for (const [gameId, credits] of Map.groupBy(rows, (r) => r.gameId)) {
    const credited = new Set(credits.map((c) => c.igdbId));
    byGame.set(
      gameId,
      credits
        .filter((c) => c.parentIgdbId === null || !credited.has(c.parentIgdbId))
        .map((c) => ({ key: String(c.igdbId), name: c.name })),
    );
  }
  return byGame;
}

/** As franquias de cada jogo (as séries, `collections`, não entram no perfil). */
function franchiseMemberships({ db }: UserScope, gameIds: number[]) {
  const byGame = new Map<number, Tag[]>();
  if (gameIds.length === 0) return byGame;
  const rows = db
    .select({ gameId: gameSeries.gameId, igdbId: series.igdbId, name: series.name })
    .from(gameSeries)
    .innerJoin(series, eq(series.id, gameSeries.seriesId))
    .where(and(inArray(gameSeries.gameId, gameIds), eq(series.kind, "franchise")))
    .all();
  for (const row of rows) {
    const credited = byGame.get(row.gameId) ?? [];
    credited.push({ key: String(row.igdbId), name: row.name });
    byGame.set(row.gameId, credited);
  }
  return byGame;
}
