import type { PsnCredentialStatus, PsnStatus } from "../../shared/psn";
import { linkPsnSchema, psnImportSchema, setPsnCredentialSchema } from "../../shared/psn";
import type { AppDeps } from "../app";
import { createRouter, webContext } from "../lib/hono";
import { validate } from "../lib/validate";
import { logActivity } from "../services/activity";
import type { ServiceContext } from "../services/infra/context";
import {
  getPsnProfile,
  getPsnSyncState,
  linkPsnProfile,
  unlinkPsnProfile,
} from "../services/psn/account";
import { importPsnGames, previewPsnImport } from "../services/psn/import";
import { getPsnSyncRun, startPsnSync } from "../services/psn/sync";
import { requireAdmin } from "./auth";

/** O PSN ID de quem usa o app: ligar, sincronizar (em segundo plano) e importar. */
export function createPsnRoutes(deps: AppDeps) {
  const syncDeps = { catalog: deps.achievements, igdb: deps.igdb, psn: deps.psn };
  const status = (ctx: ServiceContext): PsnStatus => ({
    enabled: deps.psn.enabled,
    serverOnlineId: deps.psn.enabled ? deps.psn.credential.status().onlineId : null,
    profile: getPsnProfile(ctx),
    state: getPsnSyncState(ctx),
    run: getPsnSyncRun(ctx),
  });

  return (
    createRouter()
      .get("/", (c) => c.json<PsnStatus>(status(webContext(deps, c))))
      .put("/profile", validate("json", linkPsnSchema), async (c) => {
        const ctx = webContext(deps, c);
        await linkPsnProfile(ctx, deps.psn, c.req.valid("json"));
        return c.json<PsnStatus>(status(ctx));
      })
      .delete("/profile", (c) => {
        const ctx = webContext(deps, c);
        unlinkPsnProfile(ctx);
        return c.json<PsnStatus>(status(ctx));
      })
      // Em segundo plano: responde na hora e o app acompanha pelo GET /.
      .post("/sync", (c) => {
        const ctx = webContext(deps, c);
        startPsnSync(ctx, syncDeps);
        return c.json<PsnStatus>(status(ctx));
      })
      .get("/import", async (c) => c.json(await previewPsnImport(webContext(deps, c), syncDeps)))
      .post("/import", validate("json", psnImportSchema), async (c) => {
        const ctx = webContext(deps, c);
        const result = await importPsnGames(ctx, syncDeps, c.req.valid("json"));
        // Os troféus dos que entraram (e as bases das horas) vêm na rodada que começa agora.
        if (result.added.length > 0) startPsnSync(ctx, syncDeps);
        return c.json({ ...result, status: status(ctx) });
      })
  );
}

type Deps = Pick<AppDeps, "db" | "clock" | "psn">;

/**
 * Só o admin: a credencial da PSN do servidor (o NPSSO da conta do Zerômetro). O NPSSO entra e
 * nunca sai: a resposta é só o status.
 */
export function createAdminPsnRoutes(deps: Deps) {
  const { credential } = deps.psn;
  return createRouter()
    .use(requireAdmin)
    .get("/", async (c) => {
      const status = credential.status();
      // Ligada antes de dar para descobrir o PSN ID: tenta de novo agora.
      if (status.configured && !status.onlineId && !status.problem) {
        await deps.psn.identify();
        return c.json<PsnCredentialStatus>(credential.status());
      }
      return c.json<PsnCredentialStatus>(status);
    })
    .put("/", validate("json", setPsnCredentialSchema), async (c) => {
      await deps.psn.configure(c.req.valid("json").npsso);
      const status = credential.status();
      logActivity(deps.db, webContext(deps, c), "psn.credential.set", {
        onlineId: status.onlineId,
      });
      return c.json<PsnCredentialStatus>(status);
    })
    .delete("/", (c) => {
      credential.disconnect();
      logActivity(deps.db, webContext(deps, c), "psn.credential.delete", {});
      return c.body(null, 204);
    });
}
