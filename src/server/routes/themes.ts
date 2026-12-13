import { z } from "zod";
import type { SoundPack } from "../../shared/sounds";
import type { ThemeEditor, ThemeSaleNotice } from "../../shared/theme-data";
import { createThemeSchema, updateThemeSchema } from "../../shared/theme-schema";
import { THEME_ID_PATTERN, type ThemeCatalog } from "../../shared/themes";
import type { AppDeps } from "../app";
import { NotFoundError } from "../errors";
import { createRouter, webContext } from "../lib/hono";
import { validate } from "../lib/validate";
import {
  createTheme,
  createVariant,
  deleteDraft,
  getDerivedEditor,
  getThemeTemplate,
  publishTheme,
  unpublishTheme,
  updateTheme,
} from "../services/themes/creation";
import { isThemeOnDisplay } from "../services/group";
import { acknowledgeSales, pendingSales } from "../services/themes/sales";
import { getThemeCss, getVisibleTheme, listThemes } from "../services/themes";
import { msg } from "../../shared/i18n";

const ackSchema = z.object({ ids: z.array(z.number().int().positive()).max(100) });

/**
 * Temas: o catálogo (oficiais e derivados que o perfil pode ver, com posse e preço), o CSS de
 * cores de cada um (gerado pelo servidor), os sons próprios e a criação de temas pelos perfis
 * (rascunho → publicado; variante para mudar um publicado). A URL do CSS leva a versão (`?v=`):
 * com ela, o navegador guarda para sempre; sem ela, revalida pelo ETag.
 */
export function createThemeRoutes(deps: AppDeps) {
  return (
    createRouter()
      .get("/", (c) => c.json<ThemeCatalog>({ themes: listThemes(webContext(deps, c)) }))
      .get("/:file{[a-z0-9-]+\\.css}", (c) => {
        const id = c.req.param("file").slice(0, -".css".length);
        if (!THEME_ID_PATTERN.test(id)) throw new NotFoundError(msg("theme.notFound"));
        const ctx = webContext(deps, c);
        // Também o tema de alguém do grupo: o /friend dessa pessoa aparece nele.
        const theme = getThemeCss(ctx, id, () => isThemeOnDisplay(ctx, id));
        if (!theme) throw new NotFoundError(msg("theme.notFound"));
        const etag = `"${theme.version}"`;
        const pinned = c.req.query("v") === theme.version;
        c.header("ETag", etag);
        c.header("Cache-Control", pinned ? "private, max-age=31536000, immutable" : "no-cache");
        c.header("X-Content-Type-Options", "nosniff");
        if (c.req.header("If-None-Match") === etag) return c.body(null, 304);
        return c.body(theme.css, 200, { "Content-Type": "text/css; charset=utf-8" });
      })
      // Avisos de venda ao criador (o toast).
      .get("/sales/pending", (c) =>
        c.json<{ sales: ThemeSaleNotice[] }>({ sales: pendingSales(webContext(deps, c)) }),
      )
      .post("/sales/ack", validate("json", ackSchema), (c) => {
        acknowledgeSales(webContext(deps, c), c.req.valid("json").ids);
        return c.body(null, 204);
      })
      .get("/:id/sounds", (c) => {
        const theme = getVisibleTheme(webContext(deps, c), c.req.param("id"));
        if (!theme?.sounds) throw new NotFoundError(msg("theme.usesBaseSounds"));
        return c.json<{ sounds: SoundPack }>({ sounds: theme.sounds });
      })
      // Criar e cuidar dos próprios temas.
      .post("/", validate("json", createThemeSchema), (c) =>
        c.json<ThemeEditor>(createTheme(webContext(deps, c), c.req.valid("json")), 201),
      )
      .get("/:id/template", (c) =>
        c.json<ThemeEditor>(getThemeTemplate(webContext(deps, c), c.req.param("id"))),
      )
      .get("/:id/editor", (c) =>
        c.json<ThemeEditor>(getDerivedEditor(webContext(deps, c), c.req.param("id"))),
      )
      .patch("/:id", validate("json", updateThemeSchema), (c) =>
        c.json<ThemeEditor>(
          updateTheme(webContext(deps, c), c.req.param("id"), c.req.valid("json")),
        ),
      )
      .delete("/:id", (c) => {
        deleteDraft(webContext(deps, c), c.req.param("id"));
        return c.body(null, 204);
      })
      .post("/:id/publish", (c) =>
        c.json<ThemeEditor>(publishTheme(webContext(deps, c), c.req.param("id"))),
      )
      .post("/:id/unpublish", (c) =>
        c.json<ThemeEditor>(unpublishTheme(webContext(deps, c), c.req.param("id"))),
      )
      .post("/:id/variant", (c) =>
        c.json<ThemeEditor>(createVariant(webContext(deps, c), c.req.param("id")), 201),
      )
  );
}
