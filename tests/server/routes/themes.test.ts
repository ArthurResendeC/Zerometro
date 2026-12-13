import { describe, expect, test } from "bun:test";
import type { GroupMemberProfile } from "@shared/group";
import type { ThemeEditor, ThemeSaleNotice } from "@shared/theme-data";
import type { ThemeCatalog } from "@shared/themes";
import { officialThemeIds, themeCssUrl } from "@shared/themes";
import { coinLedger } from "@server/db/schema";
import { grantItemIn } from "@server/services/items";
import { createTestApp } from "@tests/helpers/server";

describe("/api/themes", () => {
  test("catálogo com todos os oficiais", async () => {
    const { request } = await createTestApp();
    const res = await request("/api/themes");
    expect(res.status).toBe(200);
    const { themes } = (await res.json()) as ThemeCatalog;
    expect(themes.map((t) => t.id)).toEqual([...officialThemeIds]);
  });

  test("CSS de cores: tipo, ETag, cache pela versão e 304", async () => {
    const { request } = await createTestApp();
    const { themes } = (await (await request("/api/themes")).json()) as ThemeCatalog;
    const minimal = themes.find((t) => t.id === "minimal")!;

    const pinned = await request(themeCssUrl(minimal));
    expect(pinned.status).toBe(200);
    expect(pinned.headers.get("content-type")).toBe("text/css; charset=utf-8");
    expect(pinned.headers.get("cache-control")).toContain("immutable");
    const css = await pinned.text();
    expect(css).toStartWith(':root[data-theme="minimal"][data-mode="dark"] {');

    const loose = await request("/api/themes/minimal.css");
    expect(loose.headers.get("cache-control")).toBe("no-cache");
    const etag = loose.headers.get("etag")!;
    expect(etag).toBe(`"${minimal.version}"`);

    const again = await request("/api/themes/minimal.css", { headers: { "If-None-Match": etag } });
    expect(again.status).toBe(304);
  });

  test("tema que não existe é 404", async () => {
    const { request } = await createTestApp();
    expect((await request("/api/themes/nao-existe.css")).status).toBe(404);
    expect((await request("/api/themes/Maiusculo.css")).status).toBe(404);
  });

  test("precisa estar logado", async () => {
    const { app } = await createTestApp();
    expect((await app.request("/api/themes")).status).toBe(401);
    expect((await app.request("/api/themes/minimal.css")).status).toBe(401);
  });
});

describe("/api/admin/themes", () => {
  test("o admin edita e restaura; um membro não", async () => {
    const { request, createMember } = await createTestApp();
    const patch = (body: unknown, req = request) =>
      req("/api/admin/themes/minimal", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });

    const res = await patch({ price: 320, colors: { "--primary": "#8a95ff" } });
    expect(res.status).toBe(200);
    const { themes } = (await (await request("/api/themes")).json()) as ThemeCatalog;
    expect(themes.find((t) => t.id === "minimal")!.price).toBe(320);

    expect((await patch({ colors: { "--primary": "url(x)" } })).status).toBe(400);
    expect((await patch({ colors: { "--primary; color: red": "#fff" } })).status).toBe(400);
    expect((await patch({ price: -1 })).status).toBe(400);
    expect((await patch({})).status).toBe(400);

    const member = await createMember();
    expect((await patch({ price: 1 }, member.request)).status).toBe(403);
    expect((await member.request("/api/admin/themes/minimal")).status).toBe(403);

    const reset = await request("/api/admin/themes/minimal/reset", { method: "POST" });
    expect(reset.status).toBe(200);
    expect(((await reset.json()) as { theme: { price: number } }).theme.price).toBe(250);
  });
});

const json = (body: unknown, method = "POST") => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

async function setup() {
  const app = await createTestApp();
  grantItemIn(
    app.db,
    { userId: app.userId, actor: "web", now: app.clock.now() },
    app.userId,
    { kind: "theme", itemId: "caderno" },
    "grant",
  );
  app.db
    .insert(coinLedger)
    .values({ userId: app.userId, amount: 1000, reason: "grant", refKey: "grant:t", details: {} })
    .run();
  return app;
}

describe("temas dos perfis pela API", () => {
  test("cria, edita o rascunho, publica e uma amiga compra (com aviso ao criador)", async () => {
    const { request, createMember, db, clock } = await setup();
    const created = await request(
      "/api/themes",
      json({ baseId: "caderno", name: "Caderno de Outono", price: 100 }),
    );
    expect(created.status).toBe(201);
    const { theme } = (await created.json()) as ThemeEditor;
    expect(theme).toMatchObject({ id: "u-1", status: "draft", owned: true });

    const css = await request(themeCssUrl(theme));
    expect(await css.text()).toStartWith(':root[data-theme="u-1"][data-mode="light"] {');

    const edited = await request(
      "/api/themes/u-1",
      json({ colors: { "--primary": "#8a3b12" } }, "PATCH"),
    );
    expect(edited.status).toBe(200);
    expect((await request("/api/themes/u-1/publish", { method: "POST" })).status).toBe(200);
    expect((await request("/api/themes/u-1", json({ name: "Outro" }, "PATCH"))).status).toBe(409);

    const friend = await createMember();
    grantItemIn(
      db,
      { userId: friend.userId, actor: "web", now: clock.now() },
      friend.userId,
      { kind: "theme", itemId: "caderno" },
      "grant",
    );
    db.insert(coinLedger)
      .values({
        userId: friend.userId,
        amount: 300,
        reason: "grant",
        refKey: "grant:f",
        details: {},
      })
      .run();
    const { themes } = (await (await friend.request("/api/themes")).json()) as ThemeCatalog;
    expect(themes.find((t) => t.id === "u-1")).toMatchObject({ price: 100, owned: false });
    const bought = await friend.request(
      "/api/shop/purchase",
      json({ kind: "theme", itemId: "u-1" }),
    );
    expect(bought.status).toBe(201);

    const pending = (await (await request("/api/themes/sales/pending")).json()) as {
      sales: ThemeSaleNotice[];
    };
    expect(pending.sales).toMatchObject([{ themeId: "u-1", buyer: "@amigo", coins: 70 }]);
    const ack = await request("/api/themes/sales/ack", json({ ids: [pending.sales[0]!.id] }));
    expect(ack.status).toBe(204);
    const after = (await (await request("/api/themes/sales/pending")).json()) as {
      sales: ThemeSaleNotice[];
    };
    expect(after.sales).toEqual([]);
  });

  test("o /friend mostra o tema da pessoa, e quem visita baixa as cores dele", async () => {
    const { request, createMember } = await setup();
    await request(
      "/api/themes",
      json({ baseId: "caderno", name: "Caderno de Outono", price: 100 }),
    );
    const friend = await createMember();
    const css = () => friend.request("/api/themes/u-1.css");
    const profile = async () =>
      ((await (await friend.request("/api/group/members/owner")).json()) as GroupMemberProfile)
        .theme;

    // Rascunho que o dono ainda não usa: a amiga não vê.
    expect((await css()).status).toBe(404);
    expect((await profile())?.theme.id).toBe("cartucho");

    await request("/api/settings", json({ themeId: "u-1" }, "PATCH"));
    expect((await css()).status).toBe(200);
    expect(await profile()).toMatchObject({
      theme: { id: "u-1", baseId: "caderno", creator: { handle: "owner" }, owned: false },
      inShop: false, // rascunho: não está na loja
    });

    // Saiu do grupo: o tema deixa de ser visível para quem visitaria.
    await request("/api/settings", json({ shareWithGroup: false }, "PATCH"));
    expect((await css()).status).toBe(404);
  });

  test("o modelo de um tema novo traz as cores da base, sem cobrar", async () => {
    const { request } = await setup();
    const res = await request("/api/themes/caderno/template");
    expect(res.status).toBe(200);
    const template = (await res.json()) as ThemeEditor;
    expect(template.theme.id).toBe("caderno");
    expect(template.colors.find((c) => c.token === "--background")).toMatchObject({
      edited: false,
      group: "base",
    });
    expect((await request("/api/themes/nao-existe/template")).status).toBe(404);
  });

  test("recusa CSS, tokens desconhecidos e sons malformados", async () => {
    const { request } = await setup();
    const create = (extra: Record<string, unknown>) =>
      request("/api/themes", json({ baseId: "caderno", name: "Teste", ...extra }));
    for (const colors of [
      { "--primary": "red" },
      { "--primary": "#fff; } body { display: none" },
      { "--primary": "url(https://x.test/a.png)" },
      { "--primary": "expression(alert(1))" },
      { "--primary}": "#ffffff" },
      { "--fx-": "#ffffff" },
      { "@import": "#ffffff" },
      { color: "#ffffff" },
    ]) {
      // oxlint-disable-next-line no-await-in-loop
      expect((await create({ colors })).status).toBe(400);
    }
    expect((await create({ name: "<script>" })).status).toBe(400);
    expect((await create({ name: "x".repeat(31) })).status).toBe(400);
    expect((await create({ sounds: { "session-start": { wave_type: "url(x)" } } })).status).toBe(
      400,
    );
    expect((await create({ baseId: "../etc" })).status).toBe(400);
    // Nada foi criado nem cobrado.
    const { themes } = (await (await request("/api/themes")).json()) as ThemeCatalog;
    expect(themes.some((t) => t.kind === "user")).toBe(false);
  });

  test("o tema de outro perfil não se edita, e o admin modera", async () => {
    const { request, createMember } = await setup();
    await request(
      "/api/themes",
      json({ baseId: "caderno", name: "Caderno de Outono", price: 100 }),
    );
    const friend = await createMember();
    expect((await friend.request("/api/themes/u-1", json({ name: "Meu" }, "PATCH"))).status).toBe(
      404,
    );
    expect((await friend.request("/api/themes/u-1", { method: "DELETE" })).status).toBe(404);
    expect((await friend.request("/api/admin/themes/u-1/hide", { method: "POST" })).status).toBe(
      403,
    );

    expect((await request("/api/admin/themes/u-1/hide", { method: "POST" })).status).toBe(200);
    const admin = await request(
      "/api/admin/themes/u-1",
      json({ description: "Moderado" }, "PATCH"),
    );
    expect(admin.status).toBe(200);
    expect(((await admin.json()) as ThemeEditor).status).toBe("hidden");
    expect((await request("/api/admin/themes/u-1", json({ season: [12] }, "PATCH"))).status).toBe(
      400,
    );

    const all = (await (await request("/api/admin/themes")).json()) as { themes: { id: string }[] };
    expect(all.themes.some((t) => t.id === "u-1")).toBe(true);
  });
});
