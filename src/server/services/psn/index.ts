import type { Db } from "../../db/client";
import { createSecretBox } from "../../secret-box";
import type { FetchFn } from "../infra/http-json";
import { createPsnApi, type PsnApi } from "./api";
import { createPsnCredential } from "./credential";

export type { PsnApi } from "./api";

/** A PSN do servidor: a credencial no banco, cifrada com o segredo da instância. */
export function createServerPsn(
  db: Db,
  secret: string,
  options: { fetch?: FetchFn; minIntervalMs?: number } = {},
): PsnApi {
  const box = createSecretBox(secret, "psn-credential");
  const { fetch } = options;
  return createPsnApi({
    credential: createPsnCredential({ db, box, fetch }),
    fetch,
    minIntervalMs: options.minIntervalMs,
  });
}

const KEEP_ALIVE_MS = 6 * 3_600_000;

/**
 * Mantém a credencial viva sem ninguém usar: o refresh token vence em 10 dias, então de tempos
 * em tempos a manutenção gera outro pelo NPSSO. Devolve a função que para.
 */
export function startPsnKeepAlive(psn: PsnApi, intervalMs = KEEP_ALIVE_MS): () => void {
  const run = () =>
    psn.credential.keepAlive().catch((error: unknown) => {
      console.error("PSN: falha ao renovar a credencial:", error);
    });
  void run();
  const timer = setInterval(run, intervalMs);
  return () => clearInterval(timer);
}
