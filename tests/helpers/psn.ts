// A Sony de mentira dos testes da PSN: a autenticação (NPSSO → tokens, refresh) e, por cima,
// as rotas da API que cada teste quiser.

import type { Db } from "@server/db/client";
import { createServerPsn, type PsnApi } from "@server/services/psn";
import type {
  PsnEarnedTrophy,
  PsnPlayedTitle,
  PsnTrophyDefinition,
  PsnTrophyTitle,
  TrophyCounts,
} from "@server/services/psn/map";

export const NPSSO = "a".repeat(64);

/** A Sony de mentira: quais NPSSOs e refresh tokens ainda valem, e o que foi chamado. */
export function fakeSony() {
  const state = {
    validNpsso: new Set([NPSSO]),
    validRefresh: new Set<string>(),
    issued: 0,
    calls: [] as string[],
  };
  const tokens = () => {
    state.issued++;
    const refresh = `refresh-${state.issued}`;
    state.validRefresh.add(refresh);
    return Response.json({
      access_token: `access-${state.issued}`,
      expires_in: 3600,
      refresh_token: refresh,
      refresh_token_expires_in: 10 * 86_400,
    });
  };
  const fetch = async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input.toString());
    const headers = new Headers(init?.headers);
    if (url.pathname.endsWith("/authorize")) {
      state.calls.push("authorize");
      const npsso = /npsso=(\w+)/.exec(headers.get("cookie") ?? "")?.[1] ?? "";
      if (!state.validNpsso.has(npsso)) return new Response(null, { status: 200 });
      return new Response(null, {
        status: 302,
        headers: { location: "com.scee.psxandroid.scecompcall://redirect/?code=v3.CODE&cid=x" },
      });
    }
    if (url.pathname.endsWith("/token")) {
      const body = new URLSearchParams(String(init?.body));
      state.calls.push(body.get("grant_type")!);
      if (body.get("grant_type") === "authorization_code" && body.get("code") === "v3.CODE") {
        return tokens();
      }
      if (body.get("grant_type") === "refresh_token") {
        if (state.validRefresh.has(body.get("refresh_token")!)) return tokens();
        return Response.json({ error: "invalid_grant" }, { status: 400 });
      }
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    }
    return new Response("?", { status: 404 });
  };
  return { state, fetch };
}

/** Uma conta da PSN de mentira (o que a Sony mostraria do perfil). */
export interface FakePsnAccount {
  accountId: string;
  onlineId: string;
  /** Esconde jogos e troféus (403). */
  private?: boolean;
  played: PsnPlayedTitle[];
  trophyTitles: PsnTrophyTitle[];
  /** titleId → lista de troféus (o que a PSN liga). */
  titleLinks: Record<string, string>;
  earned: Record<string, PsnEarnedTrophy[]>;
}

export interface FakeTrophySet {
  name: string;
  platform: string;
  service: "trophy" | "trophy2";
  trophies: PsnTrophyDefinition[];
}

const counts = (partial: Partial<TrophyCounts> = {}): TrophyCounts => ({
  bronze: 0,
  silver: 0,
  gold: 0,
  platinum: 0,
  ...partial,
});

/** Um jogo jogado (ISO do tempo a partir dos minutos). */
export function fakePlayed(
  overrides: Partial<PsnPlayedTitle> & { minutes?: number } = {},
): PsnPlayedTitle {
  const { minutes = 600, ...rest } = overrides;
  return {
    titleId: "PPSA01234_00",
    name: "Elden Ring",
    category: "ps5_native_game",
    service: "none_purchased",
    playCount: 3,
    firstPlayedDateTime: "2026-01-01T00:00:00Z",
    lastPlayedDateTime: "2026-11-18T22:00:00Z",
    playDuration: `PT${Math.floor(minutes / 60)}H${minutes % 60}M`,
    concept: { id: 10000176 },
    ...rest,
  };
}

/** O resumo de uma lista da conta. */
export function fakeTrophyTitle(overrides: Partial<PsnTrophyTitle> = {}): PsnTrophyTitle {
  return {
    npCommunicationId: "NPWR22810_00",
    npServiceName: "trophy2",
    trophyTitleName: "ELDEN RING™",
    trophyTitlePlatform: "PS5",
    progress: 10,
    earnedTrophies: counts({ bronze: 1 }),
    definedTrophies: counts({ bronze: 2, platinum: 1 }),
    lastUpdatedDateTime: "2026-11-18T22:00:00Z",
    ...overrides,
  };
}

/** Uma lista com 3 troféus (platina, 2 bronzes). */
export function fakeTrophySet(overrides: Partial<FakeTrophySet> = {}): FakeTrophySet {
  return {
    name: "ELDEN RING™",
    platform: "PS5",
    service: "trophy2",
    trophies: [
      { trophyId: 0, trophyHidden: false, trophyType: "platinum", trophyName: "Elden Lord" },
      { trophyId: 1, trophyHidden: false, trophyType: "bronze", trophyName: "Roundtable Hold" },
      { trophyId: 2, trophyHidden: true, trophyType: "bronze", trophyName: "Segredo" },
    ],
    ...overrides,
  };
}

export const SERVER_ONLINE_ID = "zerometro_app";

const json = (body: unknown, status = 200) => Response.json(body, { status });
const notFound = () => json({ error: { code: 2240525, message: "Resource not found" } }, 404);
const forbidden = () =>
  json({ error: { code: 2240526, message: "Not permitted by access control" } }, 403);

/**
 * A PSN inteira de mentira (autenticação + API), para o cliente de verdade. `calls` guarda os
 * caminhos pedidos; contas e listas podem mudar no meio do teste.
 */
export function fakePsnServer(
  accounts: FakePsnAccount[] = [],
  sets: Record<string, FakeTrophySet> = {},
) {
  const sony = fakeSony();
  const calls: string[] = [];

  const fetch = async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input.toString());
    if (url.hostname === "ca.account.sony.com") return sony.fetch(input, init);
    const path = url.pathname;
    calls.push(path);
    const profile = /\/userProfile\/v1\/users\/([^/]+)\/profile2$/.exec(path);
    if (profile) {
      const account = accounts.find((a) => a.onlineId === decodeURIComponent(profile[1]!));
      return account
        ? json({ profile: { onlineId: account.onlineId, accountId: account.accountId } })
        : json({ error: { code: 2105356, message: "User not found" } }, 404);
    }
    if (path === "/api/trophy/v1/users/me/trophySummary") return json({ accountId: "server" });
    if (path === "/api/userProfile/v1/internal/users/server/profiles") {
      return json({ onlineId: SERVER_ONLINE_ID });
    }
    const set =
      /^\/api\/trophy\/v1\/npCommunicationIds\/([^/]+)\/trophyGroups(\/all\/trophies)?$/.exec(path);
    if (set) {
      const found = sets[set[1]!];
      if (!found || url.searchParams.get("npServiceName") !== found.service) return notFound();
      return set[2]
        ? json({ trophies: found.trophies })
        : json({ trophyTitleName: found.name, trophyTitlePlatform: found.platform });
    }
    const user = /^\/api\/(?:gamelist\/v2|trophy\/v1)\/users\/(\d+)\/(.+)$/.exec(path);
    const account = user && accounts.find((a) => a.accountId === user[1]);
    if (!user || !account) return notFound();
    if (account.private) return forbidden();
    const rest = user[2]!;
    if (rest === "titles") {
      return json({ titles: account.played, totalItemCount: account.played.length });
    }
    if (rest === "trophyTitles") {
      return json({
        trophyTitles: account.trophyTitles,
        totalItemCount: account.trophyTitles.length,
      });
    }
    if (rest === "titles/trophyTitles") {
      const ids = url.searchParams.get("npTitleIds")?.split(",") ?? [];
      return json({
        titles: ids.map((id) => ({
          npTitleId: id,
          trophyTitles: account.titleLinks[id]
            ? [{ npCommunicationId: account.titleLinks[id] }]
            : [],
        })),
      });
    }
    const earned = /^npCommunicationIds\/([^/]+)\/trophyGroups\/all\/trophies$/.exec(rest);
    if (earned) {
      const trophies = account.earned[earned[1]!];
      return trophies ? json({ trophies }) : notFound();
    }
    return notFound();
  };
  return { fetch, calls, sony };
}

/** A PSN do servidor já ligada (NPSSO aceito), falando com a `server` de mentira. */
export async function createTestPsn(
  db: Db,
  server: ReturnType<typeof fakePsnServer>,
): Promise<PsnApi> {
  const psn = createServerPsn(db, "segredo", { fetch: server.fetch, minIntervalMs: 0 });
  await psn.configure(NPSSO);
  return psn;
}
