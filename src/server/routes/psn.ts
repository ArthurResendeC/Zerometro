import type { PsnCredentialStatus } from "../../shared/psn";
import { setPsnCredentialSchema } from "../../shared/psn";
import type { AppDeps } from "../app";
import { createRouter, webContext } from "../lib/hono";
import { validate } from "../lib/validate";
import { logActivity } from "../services/activity";
import { requireAdmin } from "./auth";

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
