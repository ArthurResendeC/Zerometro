import { createRouter, webContext } from "../lib/hono";
import type { AppDeps } from "../app";
import { getStreakMinMinutes } from "../services/instance-settings";
import { recapImageFileName, recapImageQuerySchema, recapQuerySchema } from "../../shared/recap";
import { statsPeriodSchema } from "../../shared/stats";
import { validate } from "../lib/validate";
import { getRecap } from "../services/recap";
import { getTimeline } from "../services/timeline";
import { getBacklogForecast, getForecastHistory } from "../services/forecast";
import { DEFAULT_FORECAST_STATUSES, forecastQuerySchema } from "../../shared/forecast";
import { getPurchaseStats } from "../services/purchases";
import {
  recapImageTheme,
  renderRecapImage,
  renderYearRecapImage,
} from "../services/recap-image/api";
import { getHeatmap, getPeriodBreakdown, getRecords, getRhythm, getStats } from "../services/stats";
import {
  yearAwardInputSchema,
  yearAwardQuerySchema,
  yearRecapImageFileName,
  yearRecapImageQuerySchema,
  yearRecapQuerySchema,
} from "../../shared/year-recap";
import { getYearRecap } from "../services/year-recap";
import { clearYearAward, listYearAwards, setYearAward } from "../services/year-awards";

export function createStatsRoutes(deps: AppDeps) {
  return (
    createRouter()
      .get("/", (c) => {
        const ctx = webContext(deps, c);
        return c.json(
          getStats(ctx, { today: ctx.today, streakMinMinutes: getStreakMinMinutes(ctx.db) }),
        );
      })
      // Histórico da previsão do backlog (a conta roda na web, para recalcular na hora e offline).
      .get("/forecast-history", (c) => {
        const ctx = webContext(deps, c);
        return c.json(getForecastHistory(ctx, ctx.today));
      })
      // A previsão calculada aqui (a extensão do Raycast não roda a conta).
      .get("/forecast", validate("query", forecastQuerySchema), (c) => {
        const ctx = webContext(deps, c);
        const { statuses, ...options } = c.req.valid("query");
        return c.json(
          getBacklogForecast(ctx, {
            ...options,
            today: ctx.today,
            statuses: statuses ?? DEFAULT_FORECAST_STATUSES,
          }),
        );
      })
      .get("/heatmap", validate("query", statsPeriodSchema), (c) => {
        const ctx = webContext(deps, c);
        const { year } = c.req.valid("query");
        return c.json(
          getHeatmap(ctx, {
            today: ctx.today,
            streakMinMinutes: getStreakMinMinutes(ctx.db),
            year,
          }),
        );
      })
      .get("/breakdown", validate("query", statsPeriodSchema), (c) => {
        const ctx = webContext(deps, c);
        const { year } = c.req.valid("query");
        return c.json(getPeriodBreakdown(ctx, { today: ctx.today, year }));
      })
      .get("/rhythm", validate("query", statsPeriodSchema), (c) => {
        const ctx = webContext(deps, c);
        const { year } = c.req.valid("query");
        return c.json(getRhythm(ctx, { today: ctx.today, timeZone: ctx.timeZone, year }));
      })
      .get("/records", validate("query", statsPeriodSchema), (c) => {
        const ctx = webContext(deps, c);
        const { year } = c.req.valid("query");
        return c.json(getRecords(ctx, { today: ctx.today, year }));
      })
      .get("/purchases", validate("query", statsPeriodSchema), (c) => {
        const ctx = webContext(deps, c);
        const { year } = c.req.valid("query");
        return c.json(getPurchaseStats(ctx, { today: ctx.today, year }));
      })
      .get("/timeline", validate("query", statsPeriodSchema), (c) => {
        const ctx = webContext(deps, c);
        const { year } = c.req.valid("query");
        return c.json(getTimeline(ctx, { today: ctx.today, year }));
      })
      .get("/recap", validate("query", recapQuerySchema), (c) => {
        const ctx = webContext(deps, c);
        const { period, date } = c.req.valid("query");
        return c.json(getRecap(ctx, { today: ctx.today, timeZone: ctx.timeZone, period, date }));
      })
      .get("/recap/image", validate("query", recapImageQuerySchema), async (c) => {
        const ctx = webContext(deps, c);
        const { period, date, format, slide, theme } = c.req.valid("query");
        const recap = getRecap(ctx, { today: ctx.today, timeZone: ctx.timeZone, period, date });
        const png = await renderRecapImage(deps.recapImages, recap, {
          format,
          slide,
          theme: recapImageTheme(ctx, theme),
          locale: ctx.locale,
        });
        const name = recapImageFileName(recap, slide ?? format, ctx.locale);
        return c.body(png, 200, {
          "Content-Type": "image/png",
          "Content-Disposition": `inline; filename="${name}"`,
          // Muda a cada sessão registrada: cache curto, só no aparelho.
          "Cache-Control": "private, max-age=60",
        });
      })
      .get("/year-recap", validate("query", yearRecapQuerySchema), (c) => {
        const ctx = webContext(deps, c);
        const { year } = c.req.valid("query");
        return c.json(getYearRecap(ctx, { today: ctx.today, timeZone: ctx.timeZone, year }));
      })
      .get("/year-recap/image", validate("query", yearRecapImageQuerySchema), async (c) => {
        const ctx = webContext(deps, c);
        const { year, format, slide, theme } = c.req.valid("query");
        const recap = getYearRecap(ctx, { today: ctx.today, timeZone: ctx.timeZone, year });
        const png = await renderYearRecapImage(deps.recapImages, recap, {
          format,
          slide,
          theme: recapImageTheme(ctx, theme),
          locale: ctx.locale,
        });
        const name = yearRecapImageFileName(recap.year, slide ?? format);
        return c.body(png, 200, {
          "Content-Type": "image/png",
          "Content-Disposition": `inline; filename="${name}"`,
          "Cache-Control": "private, max-age=60",
        });
      })
      // Os jogos do ano de quem pede (perfil e página do jogo).
      .get("/year-awards", (c) => c.json(listYearAwards(webContext(deps, c))))
      // O jogo do ano eleito no mata-mata (votar de novo troca; o DELETE desfaz).
      .put("/year-recap/award", validate("json", yearAwardInputSchema), (c) => {
        const ctx = webContext(deps, c);
        return c.json(setYearAward(ctx, c.req.valid("json")));
      })
      .delete("/year-recap/award", validate("query", yearAwardQuerySchema), (c) => {
        const ctx = webContext(deps, c);
        clearYearAward(ctx, c.req.valid("query").year);
        return c.body(null, 204);
      })
  );
}
