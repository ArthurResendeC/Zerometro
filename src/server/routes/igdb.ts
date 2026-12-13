import { z } from "zod";
import { igdbIdSchema, igdbSearchQuerySchema } from "../../shared/igdb";
import type { AppDeps } from "../app";
import { localizeGameType } from "../services/igdb/api";
import { createRouter } from "../lib/hono";
import { validate } from "../lib/validate";

export function createIgdbRoutes({ igdb, gamePages }: Pick<AppDeps, "igdb" | "gamePages">) {
  return createRouter()
    .get("/search", validate("query", igdbSearchQuerySchema), async (c) => {
      const { q, limit } = c.req.valid("query");
      const locale = c.get("locale");
      const results = await igdb.searchGames(q, limit);
      // Cada busca devolve objetos novos: dá para traduzir o tipo no lugar.
      for (const game of results) game.gameType = localizeGameType(game.gameType, locale);
      return c.json({ results });
    })
    .get("/games/:igdbId", validate("param", z.object({ igdbId: igdbIdSchema })), async (c) => {
      const { value, updatedAt } = await gamePages.get(c.req.valid("param").igdbId);
      return c.json({ game: value, updatedAt });
    });
}
