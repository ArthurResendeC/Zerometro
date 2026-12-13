import {
  AchievementSourceError,
  AppError,
  NotFoundError,
  PsnProfilePrivateError,
} from "../../errors";
import type { FetchedAchievementSet, PsnTrophySource } from "../achievements/sources";
import type { FetchFn } from "../infra/http-json";
import { createRequestGate, parseRetryAfter, type RequestGate } from "../infra/rate-gate";
import type { PsnCredential } from "./credential";
import {
  type PsnEarnedTrophy,
  type PsnPlayedTitle,
  type PsnTrophyDefinition,
  type PsnTrophyTitle,
  toFetchedSet,
} from "./map";
import { msg } from "../../../shared/i18n";

// As chamadas à PSN que o Zerômetro usa, com a credencial do servidor (`credential.ts`). Todas
// passam pela mesma fila e pelo mesmo disjuntor (`infra/rate-gate.ts`): o limite da Sony não é
// documentado (179 listas seguidas passaram num teste), então vai sem pressa e para tudo no 429.

const API_BASE = "https://m.np.playstation.com/api/";
const PROFILE_BASE = "https://us-prof.np.community.playstation.net/userProfile/v1/users/";
const MIN_INTERVAL_MS = 200;
const TIMEOUT_MS = 15_000;
/** Quantos titleIds por chamada no "jogo → lista de troféus" (o limite da PSN). */
const LINK_BATCH = 5;
const PLAYED_PAGE = 200;
const TROPHY_TITLES_PAGE = 800;

type NpServiceName = "trophy" | "trophy2";

interface PsnProfile {
  accountId: string;
  onlineId: string;
  avatarUrl: string | null;
}

export interface PsnApi extends PsnTrophySource {
  readonly credential: PsnCredential;
  /** Configura a credencial e descobre o onlineId da conta do servidor. */
  configure(npsso: string): Promise<void>;
  /** Descobre o PSN ID da conta do servidor (sem erro se não der). */
  identify(): Promise<void>;
  /** Perfil pelo PSN ID. NotFoundError se não existir. */
  findProfile(onlineId: string): Promise<PsnProfile>;
  /** Jogos com tempo jogado (todas as páginas). PsnProfilePrivateError se esconder. */
  getPlayedTitles(accountId: string): Promise<PsnPlayedTitle[]>;
  /** Listas de troféus da conta, com o resumo. PsnProfilePrivateError se esconder. */
  getTrophyTitles(accountId: string): Promise<PsnTrophyTitle[]>;
  /** titleId (CUSA…/PPSA…) → lista de troféus (NPWR…), para os que a PSN liga. */
  getTitleLinks(accountId: string, titleIds: string[]): Promise<Map<string, string>>;
  /** Troféus da lista que a conta tem (com a data e a raridade). */
  getEarned(
    accountId: string,
    npCommunicationId: string,
    service: NpServiceName,
  ): Promise<PsnEarnedTrophy[]>;
  /** A lista com a raridade de quem tem (a definição sozinha não traz). */
  getTrophySet(
    npCommunicationId: string,
    service: NpServiceName,
    earned?: PsnEarnedTrophy[],
  ): Promise<FetchedAchievementSet | null>;
  pausedUntil(): Date | null;
}

export interface PsnApiOptions {
  credential: PsnCredential;
  fetch?: FetchFn;
  now?: () => number;
  sleep?: (ms: number) => Promise<unknown>;
  minIntervalMs?: number;
  gate?: RequestGate;
}

interface RawError {
  error?: { code?: number; message?: string };
}

interface RawProfile2 {
  profile?: {
    onlineId: string;
    accountId: string;
    avatarUrls?: { avatarUrl: string }[];
  };
}

interface RawGroups {
  trophyTitleName?: string;
  trophyTitlePlatform?: string;
}

interface Reply<T> {
  status: number;
  body: T & RawError;
}

const fail = (reply: Reply<unknown>, path: string) =>
  new AchievementSourceError(
    reply.body.error?.message
      ? msg("source.httpDetail", {
          source: msg("sourceNameStart.psn"),
          status: reply.status,
          path,
          detail: reply.body.error.message,
        })
      : msg("source.http", { source: msg("sourceNameStart.psn"), status: reply.status, path }),
  );

export function createPsnApi(options: PsnApiOptions): PsnApi {
  const { credential } = options;
  const fetchFn = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  const gate =
    options.gate ??
    createRequestGate({
      source: "psn",
      minIntervalMs: options.minIntervalMs ?? MIN_INTERVAL_MS,
      now,
      sleep: options.sleep,
    });
  /** Qual serviço cada lista usa (vem no resumo da conta): poupa a tentativa errada. */
  const services = new Map<string, NpServiceName>();

  /** GET com o token; 401 renova e tenta uma vez; 429 abre o disjuntor. */
  async function get<T>(url: string, path: string, retried = false): Promise<Reply<T>> {
    const token = await credential.accessToken();
    await gate.acquire();
    let res: Response;
    try {
      res = await fetchFn(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          // Nomes e descrições dos troféus em português, quando o jogo tem.
          "Accept-Language": "pt-BR",
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new AchievementSourceError(
        msg("source.network", { source: msg("sourceName.psn"), path }),
        {
          cause: error,
        },
      );
    }
    if (res.status === 429)
      throw gate.rateLimited(parseRetryAfter(res.headers.get("retry-after"), now()));
    gate.succeeded();
    if (res.status === 401 && !retried) {
      credential.invalidate();
      return get<T>(url, path, true);
    }
    if (res.status >= 500 || res.status === 401) {
      throw new AchievementSourceError(
        msg("source.http", { source: msg("sourceNameStart.psn"), status: res.status, path }),
      );
    }
    try {
      return { status: res.status, body: (await res.json()) as T & RawError };
    } catch (error) {
      throw new AchievementSourceError(
        msg("source.invalidResponse", { source: msg("sourceNameStart.psn"), path }),
        {
          cause: error,
        },
      );
    }
  }

  /** Uma chamada sobre o perfil de alguém: 403 é privacidade. */
  async function userGet<T>(path: string, params: Record<string, string | number> = {}) {
    const url = new URL(path, API_BASE);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
    const reply = await get<T>(url.toString(), path);
    if (reply.status === 403) throw new PsnProfilePrivateError(credential.status().onlineId);
    if (reply.status >= 400) throw fail(reply, path);
    return reply.body;
  }

  /** Definição da lista; null se não existir nesse serviço. */
  async function definitions(npCommunicationId: string, service: NpServiceName) {
    const base = `trophy/v1/npCommunicationIds/${npCommunicationId}`;
    const url = (path: string) => `${API_BASE}${path}?npServiceName=${service}`;
    const groups = await get<RawGroups>(url(`${base}/trophyGroups`), `${base}/trophyGroups`);
    if (groups.status === 404) return null;
    if (groups.status >= 400) throw fail(groups, `${base}/trophyGroups`);
    const path = `${base}/trophyGroups/all/trophies`;
    const list = await get<{ trophies?: PsnTrophyDefinition[] }>(url(path), path);
    if (list.status === 404) return null;
    if (list.status >= 400) throw fail(list, path);
    return { groups: groups.body, trophies: list.body.trophies ?? [] };
  }

  async function getTrophySet(
    npCommunicationId: string,
    service: NpServiceName,
    earned: PsnEarnedTrophy[] = [],
  ): Promise<FetchedAchievementSet | null> {
    const found = await definitions(npCommunicationId, service);
    if (!found || found.trophies.length === 0) return null;
    return toFetchedSet(
      npCommunicationId,
      found.groups.trophyTitleName ?? null,
      found.groups.trophyTitlePlatform ?? null,
      found.trophies,
      earned,
    );
  }

  const api: PsnApi = {
    credential,

    get enabled() {
      return credential.configured;
    },

    async configure(npsso) {
      await credential.configure(npsso);
      await api.identify();
    },

    async identify() {
      // O onlineId da própria conta: os usuários adicionam como amigo para "Somente amigos". O
      // perfil não aceita "me" (400), os troféus aceitam: "me" → accountId → perfil.
      try {
        const me = await userGet<{ accountId?: string }>("trophy/v1/users/me/trophySummary");
        if (!me.accountId) return;
        const profile = await userGet<{ onlineId?: string }>(
          `userProfile/v1/internal/users/${me.accountId}/profiles`,
        );
        credential.setOnlineId(profile.onlineId ?? null);
      } catch (error) {
        if (!(error instanceof AppError)) throw error;
      }
    },

    async findProfile(onlineId) {
      const path = `${encodeURIComponent(onlineId)}/profile2`;
      const url = `${PROFILE_BASE}${path}?fields=onlineId,accountId,avatarUrls`;
      const reply = await get<RawProfile2>(url, "profile2");
      if (reply.status === 404 || (reply.status < 400 && !reply.body.profile)) {
        throw new NotFoundError(msg("psn.idNotFound", { onlineId }));
      }
      if (reply.status >= 400) throw fail(reply, "profile2");
      const profile = reply.body.profile!;
      return {
        accountId: profile.accountId,
        onlineId: profile.onlineId,
        avatarUrl: profile.avatarUrls?.at(-1)?.avatarUrl ?? null,
      };
    },

    async getPlayedTitles(accountId) {
      const titles: PsnPlayedTitle[] = [];
      for (let offset = 0; ; offset += PLAYED_PAGE) {
        // oxlint-disable-next-line no-await-in-loop -- páginas em sequência, pela fila
        const page = await userGet<{ titles?: PsnPlayedTitle[]; totalItemCount?: number }>(
          `gamelist/v2/users/${accountId}/titles`,
          { limit: PLAYED_PAGE, offset },
        );
        const got = page.titles ?? [];
        titles.push(...got);
        if (got.length < PLAYED_PAGE || titles.length >= (page.totalItemCount ?? 0)) break;
      }
      return titles;
    },

    async getTrophyTitles(accountId) {
      const titles: PsnTrophyTitle[] = [];
      for (let offset = 0; ; offset += TROPHY_TITLES_PAGE) {
        // oxlint-disable-next-line no-await-in-loop -- páginas em sequência, pela fila
        const page = await userGet<{ trophyTitles?: PsnTrophyTitle[]; totalItemCount?: number }>(
          `trophy/v1/users/${accountId}/trophyTitles`,
          { limit: TROPHY_TITLES_PAGE, offset },
        );
        const got = page.trophyTitles ?? [];
        titles.push(...got);
        if (got.length < TROPHY_TITLES_PAGE || titles.length >= (page.totalItemCount ?? 0)) break;
      }
      for (const title of titles) services.set(title.npCommunicationId, title.npServiceName);
      return titles;
    },

    async getTitleLinks(accountId, titleIds) {
      const links = new Map<string, string>();
      for (let i = 0; i < titleIds.length; i += LINK_BATCH) {
        // oxlint-disable-next-line no-await-in-loop -- 5 por chamada, pela fila
        const page = await userGet<{
          titles?: { npTitleId: string; trophyTitles?: { npCommunicationId: string }[] }[];
        }>(`trophy/v1/users/${accountId}/titles/trophyTitles`, {
          npTitleIds: titleIds.slice(i, i + LINK_BATCH).join(","),
        });
        for (const title of page.titles ?? []) {
          const set = title.trophyTitles?.[0];
          if (set) links.set(title.npTitleId, set.npCommunicationId);
        }
      }
      return links;
    },

    async getEarned(accountId, npCommunicationId, service) {
      const page = await userGet<{ trophies?: PsnEarnedTrophy[] }>(
        `trophy/v1/users/${accountId}/npCommunicationIds/${npCommunicationId}/trophyGroups/all/trophies`,
        { npServiceName: service },
      );
      return page.trophies ?? [];
    },

    getTrophySet,

    /** Para o catálogo (lista ligada à mão): tenta o serviço conhecido, senão os dois. */
    async getAchievementSet(npCommunicationId) {
      const known = services.get(npCommunicationId);
      const order: NpServiceName[] = known
        ? [known]
        : // PS5 (trophy2) é o mais comum nas listas novas.
          ["trophy2", "trophy"];
      for (const service of order) {
        // oxlint-disable-next-line no-await-in-loop -- só tenta o segundo se o primeiro não tiver
        const set = await getTrophySet(npCommunicationId, service);
        if (set) {
          services.set(npCommunicationId, service);
          return set;
        }
      }
      return null;
    },

    pausedUntil: () => gate.pausedUntil(),
  };
  return api;
}
