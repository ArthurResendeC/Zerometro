import { beforeEach, describe, expect, test } from "bun:test";
import {
  AchievementSourceError,
  NotFoundError,
  PsnProfilePrivateError,
  SourceRateLimitedError,
} from "@server/errors";
import { createSecretBox } from "@server/secret-box";
import { createTestContext } from "@tests/helpers/server";
import { createPsnApi, type PsnApi } from "@server/services/psn/api";
import { createPsnCredential } from "@server/services/psn/credential";
import { fakeSony, NPSSO } from "@tests/helpers/psn";

const ACCOUNT = "1000000000000000099";
type Handler = (url: URL, auth: string | null) => Response | undefined;

let handler: Handler;
let seen: URL[];
let sony: ReturnType<typeof fakeSony>;
let api: PsnApi;

beforeEach(async () => {
  handler = () => undefined;
  seen = [];
  sony = fakeSony();
  const fetch = async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input.toString());
    if (url.hostname === "ca.account.sony.com") return sony.fetch(input, init);
    seen.push(url);
    const auth = new Headers(init?.headers).get("authorization");
    return handler(url, auth) ?? Response.json({ error: { message: "?" } }, { status: 404 });
  };
  const credential = createPsnCredential({
    db: createTestContext().db,
    box: createSecretBox("segredo", "psn-credential"),
    fetch,
  });
  api = createPsnApi({ credential, fetch, minIntervalMs: 0, sleep: async () => {} });
  handler = (url) =>
    url.pathname.endsWith("/users/me/trophySummary")
      ? Response.json({ accountId: "999" })
      : url.pathname.endsWith("/users/999/profiles")
        ? Response.json({ onlineId: "Zerometro_BR" })
        : undefined;
  await api.configure(NPSSO);
  seen = [];
});

const title = (i: number) => ({ titleId: `CUSA${i}`, name: `Jogo ${i}`, concept: { id: i } });

describe("createPsnApi", () => {
  test("configura e descobre o PSN ID da conta do servidor", () => {
    expect(api.enabled).toBe(true);
    expect(api.credential.status()).toMatchObject({ onlineId: "Zerometro_BR", problem: null });
  });

  test("perfil pelo PSN ID, e o 404 vira NotFound", async () => {
    handler = (url) =>
      url.pathname.includes("/IAmFreestyler_/")
        ? Response.json({
            profile: {
              onlineId: "IAmFreestyler_",
              accountId: ACCOUNT,
              avatarUrls: [{ avatarUrl: "p.png" }, { avatarUrl: "g.png" }],
            },
          })
        : Response.json({ error: { code: 2105356, message: "User not found" } }, { status: 404 });
    expect(await api.findProfile("IAmFreestyler_")).toEqual({
      accountId: ACCOUNT,
      onlineId: "IAmFreestyler_",
      avatarUrl: "g.png",
    });
    await expect(api.findProfile("ninguem")).rejects.toThrow(NotFoundError);
  });

  test("jogos jogados: todas as páginas; 403 é privacidade, citando a conta do servidor", async () => {
    handler = (url) => {
      const offset = Number(url.searchParams.get("offset"));
      const titles = Array.from({ length: offset === 0 ? 200 : 3 }, (_, i) => title(offset + i));
      return Response.json({ titles, totalItemCount: 203 });
    };
    expect(await api.getPlayedTitles(ACCOUNT)).toHaveLength(203);
    expect(seen.map((u) => u.searchParams.get("offset"))).toEqual(["0", "200"]);
    expect(seen[0]?.pathname).toBe(`/api/gamelist/v2/users/${ACCOUNT}/titles`);

    handler = () =>
      Response.json(
        { error: { code: 2240526, message: "Not permitted by access control" } },
        { status: 403 },
      );
    const error = await api.getPlayedTitles(ACCOUNT).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PsnProfilePrivateError);
    expect((error as Error).message).toContain("Zerometro_BR");
  });

  test("ligação jogo → lista: 5 titleIds por chamada", async () => {
    handler = (url) =>
      Response.json({
        titles: url.searchParams
          .get("npTitleIds")!
          .split(",")
          .map((id) => ({
            npTitleId: id,
            trophyTitles: id === "CUSA3" ? [] : [{ npCommunicationId: `NPWR_${id}` }],
          })),
      });
    const ids = ["CUSA1", "CUSA2", "CUSA3", "CUSA4", "CUSA5", "PPSA6"];
    const links = await api.getTitleLinks(ACCOUNT, ids);
    expect(seen).toHaveLength(2);
    expect(links.get("PPSA6")).toBe("NPWR_PPSA6");
    expect(links.has("CUSA3")).toBe(false);
  });

  test("lista de troféus: nome e plataforma dos grupos; tenta o outro serviço", async () => {
    handler = (url) => {
      if (url.searchParams.get("npServiceName") !== "trophy") {
        return Response.json({ error: { message: "Resource not found" } }, { status: 404 });
      }
      if (url.pathname.endsWith("/trophyGroups")) {
        return Response.json({ trophyTitleName: "Overcooked 2\n", trophyTitlePlatform: "PS4" });
      }
      return Response.json({
        trophies: [{ trophyId: 0, trophyHidden: false, trophyType: "gold", trophyName: "Chef" }],
      });
    };
    const set = await api.getAchievementSet("NPWR14796_00");
    expect(set).toMatchObject({
      source: "psn",
      externalId: "NPWR14796_00",
      title: "Overcooked 2",
      platform: "PS4",
      achievements: [{ externalId: "0", title: "Chef", points: 90 }],
    });
    // Já sabe o serviço: a segunda vez vai direto.
    seen = [];
    await api.getAchievementSet("NPWR14796_00");
    expect(seen.map((u) => u.searchParams.get("npServiceName"))).toEqual(["trophy", "trophy"]);

    handler = () => Response.json({ error: {} }, { status: 404 });
    expect(await api.getAchievementSet("NPWR00000_00")).toBeNull();
  });

  test("401: renova o token e tenta de novo uma vez", async () => {
    const tokens: (string | null)[] = [];
    handler = (_url, auth) => {
      tokens.push(auth);
      return auth === "Bearer access-1"
        ? Response.json({}, { status: 401 })
        : Response.json({ trophyTitles: [], totalItemCount: 0 });
    };
    expect(await api.getTrophyTitles(ACCOUNT)).toEqual([]);
    expect(tokens).toEqual(["Bearer access-1", "Bearer access-2"]);
  });

  test("429 abre o disjuntor; 500 é erro da fonte", async () => {
    handler = () => new Response(null, { status: 500 });
    await expect(api.getTrophyTitles(ACCOUNT)).rejects.toThrow(AchievementSourceError);
    handler = () => new Response(null, { status: 429, headers: { "retry-after": "120" } });
    await expect(api.getTrophyTitles(ACCOUNT)).rejects.toThrow(SourceRateLimitedError);
    expect(api.pausedUntil()).not.toBeNull();
    const calls = seen.length;
    await expect(api.getEarned(ACCOUNT, "NPWR1", "trophy")).rejects.toThrow(SourceRateLimitedError);
    expect(seen.length).toBe(calls);
  });
});
