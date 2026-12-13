import { describe, expect, test } from "bun:test";
import { createTestApp } from "@tests/helpers/server";

const inLanguage = (language: string) => ({ headers: { "Accept-Language": language } });

describe("mensagens da API no idioma do Accept-Language", () => {
  test("o mesmo erro em português e em inglês, com o mesmo código", async () => {
    const { request } = await createTestApp();
    const pt = await request("/api/timer/stop", { method: "POST", ...inLanguage("pt-BR") });
    const en = await request("/api/timer/stop", {
      method: "POST",
      ...inLanguage("en-US,en;q=0.9"),
    });

    expect(pt.status).toBe(404);
    expect(en.status).toBe(404);
    expect(await pt.json()).toEqual({
      error: { code: "not_found", message: "Nenhum timer rodando" },
    });
    expect(await en.json()).toEqual({ error: { code: "not_found", message: "No timer running" } });
    expect(en.headers.get("Content-Language")).toBe("en");
  });

  test("sem Accept-Language (ou num idioma que não falamos), o português", async () => {
    const { request } = await createTestApp();
    const responses = await Promise.all(
      [{}, inLanguage("fr-FR")].map(async (init) => {
        const res = await request("/api/timer/stop", { method: "POST", ...init });
        return res.json();
      }),
    );
    for (const body of responses) {
      expect(body).toMatchObject({ error: { message: "Nenhum timer rodando" } });
    }
  });

  test("a validação do Zod também sai no idioma pedido", async () => {
    const { request } = await createTestApp();
    const res = await request("/api/timer/start", {
      method: "POST",
      headers: { "Accept-Language": "en", "Content-Type": "application/json" },
      body: JSON.stringify({ gameId: "abc" }),
    });

    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("invalid_input");
    expect(body.error.message).toContain("Invalid input: expected number");
  });

  test("o erro de quem não entrou também é traduzido", async () => {
    const { app } = await createTestApp();
    const res = await app.request("/api/library", inLanguage("en"));

    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({
      error: { code: "unauthorized", message: "Sign in again to continue" },
    });
  });

  test("o tipo do jogo na busca do IGDB vem no idioma pedido", async () => {
    const { request } = await createTestApp();
    const read = async (language: string) => {
      const res = await request("/api/igdb/search?q=persona", inLanguage(language));
      return ((await res.json()) as { results: { gameType: string | null }[] }).results;
    };
    const [pt, en] = await Promise.all([read("pt-BR"), read("en")]);

    expect(pt[0]?.gameType).toBe("Versão expandida");
    expect(en[0]?.gameType).toBe("Expanded Game");
  });
});
