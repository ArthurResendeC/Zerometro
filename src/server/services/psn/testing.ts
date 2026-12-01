// A Sony de mentira dos testes da PSN: a autenticação (NPSSO → tokens, refresh) e, por cima,
// as rotas da API que cada teste quiser.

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
