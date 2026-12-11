import { beforeEach, describe, expect, test } from "bun:test";
import { PsnCredentialError } from "@server/errors";
import { createSecretBox } from "@server/secret-box";
import { createTestContext } from "@tests/helpers/server";
import { getKv } from "@server/services/infra/kv";
import {
  createPsnCredential,
  NPSSO_EXPIRED_MESSAGE,
  type PsnCredential,
} from "@server/services/psn/credential";
import { fakeSony, NPSSO } from "@tests/helpers/psn";

const DAY = 86_400_000;

let clock: number;
let sony: ReturnType<typeof fakeSony>;
let credential: PsnCredential;
const db = () => createTestContext().db;
let database: ReturnType<typeof db>;

beforeEach(() => {
  clock = Date.parse("2026-11-30T12:00:00Z");
  database = db();
  sony = fakeSony();
  credential = createPsnCredential({
    db: database,
    box: createSecretBox("segredo", "psn-credential"),
    fetch: sony.fetch,
    now: () => clock,
  });
});

describe("credencial da PSN", () => {
  test("configura com o NPSSO e guarda tudo cifrado", async () => {
    expect(credential.configured).toBe(false);
    const status = await credential.configure(NPSSO);
    expect(status).toMatchObject({
      configured: true,
      problem: null,
      lastOkAt: new Date(clock).toISOString(),
      refreshExpiresAt: new Date(clock + 10 * DAY).toISOString(),
    });
    const raw = getKv(database, "psn:credential")!;
    expect(raw).not.toContain(NPSSO);
    expect(raw).not.toContain("refresh-1");
    expect(await credential.accessToken()).toBe("access-1");
    expect(sony.state.calls).toEqual(["authorize", "authorization_code"]);
  });

  test("NPSSO recusado: erro claro e nada guardado", async () => {
    await expect(credential.configure("b".repeat(64))).rejects.toThrow(PsnCredentialError);
    expect(credential.configured).toBe(false);
  });

  test("access vencido renova pelo refresh; chamadas juntas renovam uma vez só", async () => {
    await credential.configure(NPSSO);
    clock += 61 * 60_000;
    const tokens = await Promise.all([credential.accessToken(), credential.accessToken()]);
    expect(tokens).toEqual(["access-2", "access-2"]);
    expect(sony.state.calls.slice(2)).toEqual(["refresh_token"]);
  });

  test("refresh vencido ou recusado: gera outro pelo NPSSO, sem o admin", async () => {
    await credential.configure(NPSSO);
    sony.state.validRefresh.clear();
    credential.invalidate();
    expect(await credential.accessToken()).toBe("access-2");
    expect(sony.state.calls.slice(2)).toEqual(["refresh_token", "authorize", "authorization_code"]);

    clock += 11 * DAY; // o refresh venceu: nem tenta
    credential.invalidate();
    expect(await credential.accessToken()).toBe("access-3");
    expect(sony.state.calls.slice(5)).toEqual(["authorize", "authorization_code"]);
  });

  test("NPSSO vencido: guarda o problema para o admin e para de insistir", async () => {
    await credential.configure(NPSSO);
    sony.state.validRefresh.clear();
    sony.state.validNpsso.clear();
    credential.invalidate();
    await expect(credential.accessToken()).rejects.toThrow(NPSSO_EXPIRED_MESSAGE);
    expect(credential.status().problem).toBe(NPSSO_EXPIRED_MESSAGE);
    const calls = sony.state.calls.length;
    await expect(credential.accessToken()).rejects.toThrow(PsnCredentialError);
    expect(sony.state.calls.length).toBe(calls);

    // Um NPSSO novo resolve.
    sony.state.validNpsso.add("c".repeat(64));
    await credential.configure("c".repeat(64));
    expect(credential.status().problem).toBeNull();
  });

  test("manutenção: perto de vencer o refresh, gera outro pelo NPSSO", async () => {
    await credential.configure(NPSSO);
    clock += 5 * DAY;
    await credential.keepAlive();
    expect(sony.state.calls.length).toBe(2); // ainda faltam 5 dias
    clock += 3 * DAY;
    await credential.keepAlive();
    expect(sony.state.calls.slice(2)).toEqual(["authorize", "authorization_code"]);
    expect(credential.status().refreshExpiresAt).toBe(new Date(clock + 10 * DAY).toISOString());
  });

  test("outro SESSION_SECRET: não abre e pede um NPSSO novo", async () => {
    await credential.configure(NPSSO);
    const other = createPsnCredential({
      db: database,
      box: createSecretBox("outro", "psn-credential"),
      fetch: sony.fetch,
      now: () => clock,
    });
    await expect(other.accessToken()).rejects.toThrow(/SESSION_SECRET/);
  });

  test("desligar apaga", async () => {
    await credential.configure(NPSSO);
    credential.disconnect();
    expect(credential.status().configured).toBe(false);
    await expect(credential.accessToken()).rejects.toThrow(PsnCredentialError);
  });
});
