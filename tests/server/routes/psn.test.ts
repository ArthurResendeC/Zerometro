import { describe, expect, test } from "bun:test";
import { createTestDb } from "@server/db/client";
import { createServerPsn } from "@server/services/psn";
import { fakeSony, NPSSO } from "@tests/helpers/psn";
import { createTestApp } from "@tests/helpers/server";

/** O perfil da conta do servidor responde? (o PSN ID pode faltar na hora de ligar) */
const profileUp = { ok: true };

async function setup() {
  profileUp.ok = true;
  const db = createTestDb();
  const sony = fakeSony();
  const fetch = async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input.toString());
    if (url.hostname === "ca.account.sony.com") return sony.fetch(input, init);
    if (url.pathname.endsWith("/users/me/trophySummary")) return Response.json({ accountId: "9" });
    if (url.pathname.endsWith("/users/9/profiles") && profileUp.ok) {
      return Response.json({ onlineId: "Zerometro_BR" });
    }
    return new Response(null, { status: 404 });
  };
  const psn = createServerPsn(db, "segredo", { fetch });
  return { sony, ...(await createTestApp({ db, psn })) };
}

const put = (body: unknown) => ({
  method: "PUT",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("/api/admin/psn", () => {
  test("o admin cola o NPSSO (ou a resposta inteira do ssocookie) e vê só o status", async () => {
    const { request, achievements } = await setup();
    expect(await (await request("/api/admin/psn")).json()).toMatchObject({ configured: false });
    expect(achievements.enabled.psn).toBe(false);

    const res = await request("/api/admin/psn", put({ npsso: `{"npsso":"${NPSSO}"}` }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain(NPSSO);
    expect(text).not.toContain("access-");
    expect(JSON.parse(text)).toMatchObject({
      configured: true,
      onlineId: "Zerometro_BR",
      problem: null,
    });
    // O catálogo de troféus liga junto, com o app no ar.
    expect(achievements.enabled.psn).toBe(true);

    expect((await request("/api/admin/psn", { method: "DELETE" })).status).toBe(204);
    expect(achievements.enabled.psn).toBe(false);
  });

  test("sem o PSN ID na hora de ligar: o status tenta de novo", async () => {
    const { request } = await setup();
    profileUp.ok = false;
    const res = await request("/api/admin/psn", put({ npsso: NPSSO }));
    expect(await res.json()).toMatchObject({ configured: true, onlineId: null });
    profileUp.ok = true;
    expect(await (await request("/api/admin/psn")).json()).toMatchObject({
      onlineId: "Zerometro_BR",
    });
  });

  test("NPSSO mal colado ou recusado pela Sony", async () => {
    const { request } = await setup();
    expect((await request("/api/admin/psn", put({ npsso: "curto" }))).status).toBe(400);
    const refused = await request("/api/admin/psn", put({ npsso: "b".repeat(64) }));
    expect(refused.status).toBe(422);
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
      "psn_credential",
    );
  });

  test("só o admin", async () => {
    const { createMember } = await setup();
    const member = await createMember();
    expect((await member.request("/api/admin/psn")).status).toBe(403);
    expect((await member.request("/api/admin/psn", put({ npsso: NPSSO }))).status).toBe(403);
  });
});
