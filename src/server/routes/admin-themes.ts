import { z } from "zod";
import type { ThemeEditor } from "../../shared/theme-data";
import {
  createThemeSchema,
  officialThemePatchSchema,
  updateThemeSchema,
} from "../../shared/theme-schema";
import { isOfficialThemeId, type ThemeSummary } from "../../shared/themes";
import type { AppDeps } from "../app";
import { createRouter, webContext } from "../lib/hono";
import { parseOrThrow, validate } from "../lib/validate";
import {
  createTheme,
  deleteDraft,
  getDerivedEditor,
  publishTheme,
  setThemeHidden,
  unpublishTheme,
  updateTheme,
} from "../services/themes/creation";
import {
  getOfficialEditor,
  listAllThemes,
  resetOfficialTheme,
  updateOfficialTheme,
} from "../services/themes";
import { requireAdmin } from "./auth";

/**
 * Só o admin: editar os oficiais (preço, textos, temporada e cores, sem deploy), criar temas da
 * casa e moderar os dos perfis (editar, que vale para quem comprou, ou ocultar da loja).
 */
export function createAdminThemeRoutes(deps: AppDeps) {
  const asAdmin = { asAdmin: true };
  return (
    createRouter()
      .use(requireAdmin)
      .get("/", (c) =>
        c.json<{ themes: ThemeSummary[] }>({ themes: listAllThemes(webContext(deps, c)) }),
      )
      .post("/", validate("json", createThemeSchema), (c) =>
        c.json<ThemeEditor>(
          createTheme(webContext(deps, c), c.req.valid("json"), { house: true }),
          201,
        ),
      )
      .get("/:id", (c) => {
        const id = c.req.param("id");
        const ctx = webContext(deps, c);
        return c.json<ThemeEditor>(
          isOfficialThemeId(id) ? getOfficialEditor(ctx, id) : getDerivedEditor(ctx, id, asAdmin),
        );
      })
      // Um oficial aceita o patch dos oficiais; um derivado, o dos derivados.
      .patch("/:id", validate("json", z.record(z.string(), z.unknown())), (c) => {
        const id = c.req.param("id");
        const ctx = webContext(deps, c);
        const body = c.req.valid("json");
        return c.json<ThemeEditor>(
          isOfficialThemeId(id)
            ? updateOfficialTheme(ctx, id, parseOrThrow(officialThemePatchSchema, body))
            : updateTheme(ctx, id, parseOrThrow(updateThemeSchema, body), asAdmin),
        );
      })
      .post("/:id/reset", (c) =>
        c.json<ThemeEditor>(resetOfficialTheme(webContext(deps, c), c.req.param("id"))),
      )
      .post("/:id/publish", (c) =>
        c.json<ThemeEditor>(publishTheme(webContext(deps, c), c.req.param("id"), asAdmin)),
      )
      .post("/:id/unpublish", (c) =>
        c.json<ThemeEditor>(unpublishTheme(webContext(deps, c), c.req.param("id"), asAdmin)),
      )
      .post("/:id/hide", (c) =>
        c.json<ThemeEditor>(setThemeHidden(webContext(deps, c), c.req.param("id"), true)),
      )
      .post("/:id/unhide", (c) =>
        c.json<ThemeEditor>(setThemeHidden(webContext(deps, c), c.req.param("id"), false)),
      )
      .delete("/:id", (c) => {
        deleteDraft(webContext(deps, c), c.req.param("id"), asAdmin);
        return c.body(null, 204);
      })
  );
}
