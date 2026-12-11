import type { PsnCredentialStatus } from "../../../shared/psn";
import type { DbOrTx } from "../../db/client";
import { AchievementSourceError, AppError, PsnCredentialError } from "../../errors";
import type { SecretBox } from "../../secret-box";
import type { FetchFn } from "../infra/http-json";
import { deleteKv, getKv, setKv } from "../infra/kv";

// A credencial da PSN do servidor: o admin cola o NPSSO de uma conta da PSN dedicada ao Zerômetro
// (o cookie de https://ca.account.sony.com/api/v1/ssocookie) e o servidor troca por tokens. Essa
// conta lê os perfis dos usuários: os públicos e os de quem for amigo dela.
//
// - access token: 60 min, só em memória;
// - refresh token: 10 dias, cifrado no banco (o backup leva o banco);
// - NPSSO: ~2 meses, cifrado no banco; quando o refresh vence, gera tokens novos sem o admin.
// Quando o próprio NPSSO vence, o problema fica guardado e o admin vê nos Ajustes.

const AUTH_BASE = "https://ca.account.sony.com/api/authz/v3/oauth/";
// O app oficial da PlayStation para Android (o mesmo cliente da psn-api).
const CLIENT_ID = "09515159-7237-4370-9b40-3806e67c0891";
const CLIENT_BASIC = "MDk1MTUxNTktNzIzNy00MzcwLTliNDAtMzgwNmU2N2MwODkxOnVjUGprYTV0bnRCMktxc1A=";
const REDIRECT_URI = "com.scee.psxandroid.scecompcall://redirect";
const SCOPE = "psn:mobile.v2.core psn:clientapp";
const KV_KEY = "psn:credential";
const TIMEOUT_MS = 15_000;
/** Renova o access token um pouco antes de vencer. */
const ACCESS_MARGIN_MS = 2 * 60_000;
/** Faltando isto para o refresh vencer, a manutenção gera um novo pelo NPSSO. */
const REFRESH_RENEW_BEFORE_MS = 3 * 86_400_000;

export const NPSSO_EXPIRED_MESSAGE =
  "A Sony recusou o NPSSO da conta do Zerômetro (venceu ou a conta saiu do playstation.com). " +
  "Entre de novo no playstation.com com ela e cole um NPSSO novo nos Ajustes";

/** O que fica no banco: os segredos cifrados, o resto às claras para o admin ver. */
interface StoredCredential {
  /** Cifrado: `{ npsso, refreshToken }`. */
  secret: string;
  refreshExpiresAt: string;
  onlineId: string | null;
  configuredAt: string;
  lastOkAt: string | null;
  problem: string | null;
}

interface Secrets {
  npsso: string;
  refreshToken: string;
}

interface Tokens {
  accessToken: string;
  accessExpiresAt: number;
  refreshToken: string;
  refreshExpiresAt: number;
}

export interface PsnCredential {
  readonly configured: boolean;
  /** Troca o NPSSO por tokens e guarda. PsnCredentialError se a Sony recusar. */
  configure(npsso: string): Promise<PsnCredentialStatus>;
  /** O onlineId da conta (o cliente descobre depois de configurar). */
  setOnlineId(onlineId: string | null): void;
  disconnect(): void;
  status(): PsnCredentialStatus;
  /** Um access token válido (renova pelo refresh ou pelo NPSSO). */
  accessToken(): Promise<string>;
  /** A PSN recusou o token (401): o próximo `accessToken` renova. */
  invalidate(): void;
  /** Rodada periódica: se o refresh está para vencer, gera um novo pelo NPSSO. */
  keepAlive(): Promise<void>;
}

export interface PsnCredentialOptions {
  db: DbOrTx;
  box: SecretBox;
  fetch?: FetchFn;
  now?: () => number;
}

interface RawTokens {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  error?: string;
  error_description?: string;
}

const iso = (ms: number) => new Date(ms).toISOString();

/** A Sony recusou a credencial (não é falha de rede): vale tentar o próximo passo. */
class RejectedError extends Error {}

export function createPsnCredential(options: PsnCredentialOptions): PsnCredential {
  const { db, box } = options;
  const fetchFn = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  let memo: { token: string; expiresAt: number } | null = null;
  /** Uma renovação por vez: as chamadas que chegam juntas esperam a mesma. */
  let renewing: Promise<string> | null = null;

  function load(): StoredCredential | null {
    const raw = getKv(db, KV_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredCredential;
    } catch {
      return null;
    }
  }

  const save = (stored: StoredCredential) => setKv(db, KV_KEY, JSON.stringify(stored));

  function markProblem(problem: string) {
    const stored = load();
    if (stored) save({ ...stored, problem });
    memo = null;
    return new PsnCredentialError(problem);
  }

  async function send(url: string, init: RequestInit): Promise<Response> {
    try {
      return await fetchFn(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (error) {
      throw new AchievementSourceError("Falha de rede ao autenticar na PlayStation", {
        cause: error,
      });
    }
  }

  async function token(body: Record<string, string>): Promise<Tokens> {
    const res = await send(`${AUTH_BASE}token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${CLIENT_BASIC}`,
      },
      body: new URLSearchParams({ ...body, token_format: "jwt" }).toString(),
    });
    const raw = (await res.json().catch(() => ({}))) as RawTokens;
    if (res.status >= 500) {
      throw new AchievementSourceError(
        `A PlayStation respondeu HTTP ${res.status} na autenticação`,
      );
    }
    if (!res.ok || !raw.access_token || !raw.refresh_token) throw new RejectedError();
    const at = now();
    return {
      accessToken: raw.access_token,
      accessExpiresAt: at + (raw.expires_in ?? 3600) * 1000,
      refreshToken: raw.refresh_token,
      refreshExpiresAt: at + (raw.refresh_token_expires_in ?? 86_400) * 1000,
    };
  }

  async function fromNpsso(npsso: string): Promise<Tokens> {
    const query = new URLSearchParams({
      access_type: "offline",
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: "code",
      scope: SCOPE,
    });
    const res = await send(`${AUTH_BASE}authorize?${query}`, {
      headers: { Cookie: `npsso=${npsso}` },
      redirect: "manual",
    });
    const location = res.headers.get("location") ?? "";
    const code = new URL(location, "https://x/").searchParams.get("code");
    if (!code) {
      if (res.status >= 500) {
        throw new AchievementSourceError(
          `A PlayStation respondeu HTTP ${res.status} na autenticação`,
        );
      }
      throw new RejectedError();
    }
    return token({ code, redirect_uri: REDIRECT_URI, grant_type: "authorization_code" });
  }

  const fromRefresh = (refreshToken: string) =>
    token({ refresh_token: refreshToken, grant_type: "refresh_token", scope: SCOPE });

  /** Guarda os tokens novos e limpa o problema. */
  function store(stored: StoredCredential, npsso: string, tokens: Tokens) {
    save({
      ...stored,
      secret: box.seal(JSON.stringify({ npsso, refreshToken: tokens.refreshToken })),
      refreshExpiresAt: iso(tokens.refreshExpiresAt),
      lastOkAt: iso(now()),
      problem: null,
    });
    memo = { token: tokens.accessToken, expiresAt: tokens.accessExpiresAt };
    return tokens.accessToken;
  }

  function secretsOf(stored: StoredCredential): Secrets {
    const opened = box.open(stored.secret);
    if (!opened) {
      throw markProblem(
        "Não deu para abrir a credencial da PlayStation (o SESSION_SECRET mudou?). Cole um NPSSO novo nos Ajustes",
      );
    }
    return JSON.parse(opened) as Secrets;
  }

  /** Refresh se ainda vale; senão (ou se a Sony recusar), NPSSO; senão, problema. */
  async function renew({ skipRefresh = false } = {}): Promise<string> {
    const stored = load();
    if (!stored) {
      throw new PsnCredentialError(
        "A PlayStation não está ligada no servidor: o admin precisa colar o NPSSO nos Ajustes",
      );
    }
    const secrets = secretsOf(stored);
    if (!skipRefresh && Date.parse(stored.refreshExpiresAt) > now() + 60_000) {
      try {
        return store(stored, secrets.npsso, await fromRefresh(secrets.refreshToken));
      } catch (error) {
        if (!(error instanceof RejectedError)) throw error;
      }
    }
    try {
      return store(stored, secrets.npsso, await fromNpsso(secrets.npsso));
    } catch (error) {
      if (error instanceof RejectedError) throw markProblem(NPSSO_EXPIRED_MESSAGE);
      throw error;
    }
  }

  function renewOnce(mode?: { skipRefresh?: boolean }): Promise<string> {
    renewing ??= renew(mode).finally(() => {
      renewing = null;
    });
    return renewing;
  }

  function status(): PsnCredentialStatus {
    const stored = load();
    return {
      configured: stored !== null,
      onlineId: stored?.onlineId ?? null,
      configuredAt: stored?.configuredAt ?? null,
      lastOkAt: stored?.lastOkAt ?? null,
      refreshExpiresAt: stored?.refreshExpiresAt ?? null,
      problem: stored?.problem ?? null,
    };
  }

  return {
    get configured() {
      return getKv(db, KV_KEY) !== null;
    },

    async configure(npsso) {
      let tokens: Tokens;
      try {
        tokens = await fromNpsso(npsso);
      } catch (error) {
        if (error instanceof RejectedError) {
          throw new PsnCredentialError(
            "A Sony recusou esse NPSSO. Entre no playstation.com com a conta do Zerômetro, abra " +
              "https://ca.account.sony.com/api/v1/ssocookie e copie o valor de novo",
            422,
          );
        }
        throw error;
      }
      const stored: StoredCredential = {
        secret: "",
        refreshExpiresAt: "",
        onlineId: null,
        configuredAt: iso(now()),
        lastOkAt: null,
        problem: null,
      };
      store(stored, npsso, tokens);
      return status();
    },

    setOnlineId(onlineId) {
      const stored = load();
      if (stored) save({ ...stored, onlineId });
    },

    disconnect() {
      deleteKv(db, KV_KEY);
      memo = null;
    },

    status,

    async accessToken() {
      if (memo && memo.expiresAt - ACCESS_MARGIN_MS > now()) return memo.token;
      const stored = load();
      // Com problema guardado, não insiste na Sony a cada chamada: o admin precisa agir.
      if (stored?.problem) throw new PsnCredentialError(stored.problem);
      return renewOnce();
    },

    invalidate() {
      memo = null;
    },

    async keepAlive() {
      const stored = load();
      if (!stored || stored.problem) return;
      if (Date.parse(stored.refreshExpiresAt) - now() > REFRESH_RENEW_BEFORE_MS) return;
      try {
        await renewOnce({ skipRefresh: true });
      } catch (error) {
        // O problema já ficou guardado para o admin; falha de rede tenta de novo na próxima.
        if (!(error instanceof AppError)) throw error;
      }
    },
  };
}
