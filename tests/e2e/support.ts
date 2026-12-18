// O Zerômetro no navegador de verdade: o playwright-core dirige o Chrome que já está na máquina
// (sem baixar navegador), contra o servidor de verdade (src/server/index.ts) num banco SQLite novo,
// numa pasta temporária. O que um DOM falso não mostra (layout, redirecionamentos, cookies de
// sessão) é testado aqui. Sem Chrome, estes testes são pulados, não falham: `bun test` continua
// funcionando em qualquer lugar; defina CHROME com o caminho de um Chrome para rodá-los.
//
// Para ver os testes rodando, com a janela do Chrome aberta e cada passo mais devagar:
//   E2E_HEADED=1 bun test tests/e2e/day-games-dialog.test.ts
// E2E_SLOWMO muda a pausa entre os passos (em ms; 200 por padrão com a janela aberta).
import { afterAll, afterEach, beforeAll, describe, setDefaultTimeout } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { findChrome } from "../../scripts/chrome";
import { type Browser, type BrowserContext, chromium, type Page } from "playwright-core";

const ROOT = join(import.meta.dir, "..", "..");
const chrome = findChrome();
const headed = Boolean(process.env["E2E_HEADED"]);
const slowMo = Number(process.env["E2E_SLOWMO"] ?? (headed ? 200 : 0));

/** O limite de um teste: com a janela aberta e os passos mais lentos, ele cresce junto. */
export const e2eTimeout = (ms: number) => (headed || slowMo > 0 ? ms * 10 : ms);

if (!chrome)
  console.warn(
    "tests/e2e: nenhum Chrome encontrado (defina CHROME); os testes de navegador foram pulados.",
  );

/** `describe`, ou `describe.skip` quando não há Chrome para rodá-lo. */
export const describeE2E = chrome ? describe : describe.skip;

/** O token do admin deste teste (o servidor sobe com ele; 32 caracteres, como exige o servidor). */
const TEST_TOKEN = crypto.randomUUID().replaceAll("-", "");

export type App = {
  url: string;
  /** O banco SQLite do servidor de teste (para semear dados com os services, sem passar pela API). */
  dbPath: string;
  browser: Browser;
  /** Um contexto de navegador próprio (cookies e localStorage próprios), com o idioma pt-BR. */
  context: (width?: number, height?: number) => Promise<BrowserContext>;
  /** Uma página já no app, em `path`; sem login, o app manda para a tela de entrada. */
  open: (path?: string, width?: number) => Promise<Page>;
  /** Entra pela API com o token do admin, no mesmo contexto (o cookie de sessão fica no navegador). */
  signInAsAdmin: (context: BrowserContext) => Promise<void>;
};

/** Uma porta livre no sistema (o servidor de teste escuta nela). */
async function freePort(): Promise<number> {
  const probe = Bun.serve({ port: 0, fetch: () => new Response() });
  const port = probe.port!;
  await probe.stop(true);
  return port;
}

/**
 * O ambiente do servidor: só o necessário. As chaves de IGDB, Steam e RA vêm vazias, para que o
 * `.env` da máquina (que o Bun carrega sozinho, porque o servidor roda com cwd na raiz) não
 * ligue integrações reais nem toque no banco de desenvolvimento.
 */
function serverEnv(port: number, dbPath: string): Record<string, string> {
  return {
    PATH: process.env["PATH"] ?? "",
    HOME: process.env["HOME"] ?? "",
    NODE_ENV: "production",
    PORT: String(port),
    PUBLIC_URL: `http://127.0.0.1:${port}`,
    DATABASE_PATH: dbPath,
    TZ: "America/Sao_Paulo",
    ZEROMETRO_TOKEN: TEST_TOKEN,
    SESSION_SECRET: "",
    IGDB_CLIENT_ID: "",
    IGDB_CLIENT_SECRET: "",
    STEAM_WEB_API_KEY: "",
    RA_API_KEY: "",
  };
}

type Server = { url: string; dbPath: string; stop: () => Promise<void> };

/** Espera o servidor responder em `/api/health`; falso se ele cair ou o prazo acabar. */
async function untilHealthy(url: string, proc: Bun.Subprocess, deadline: number): Promise<boolean> {
  if (proc.exitCode !== null || Date.now() > deadline) return false;
  const ok = await fetch(`${url}/api/health`).then(
    (res) => res.ok,
    () => false,
  );
  if (ok) return true;
  await Bun.sleep(200);
  return untilHealthy(url, proc, deadline);
}

/** Sobe o servidor (`bun src/server/index.ts`) num banco novo e espera ele responder. */
async function startServer(): Promise<Server> {
  const dir = mkdtempSync(join(tmpdir(), "zerometro-e2e-"));
  const log = join(dir, "server.log");
  const port = await freePort();
  const dbPath = join(dir, "zerometro.db");
  // O registro vai para um arquivo: um pipe que ninguém lê travaria o servidor quando enchesse.
  const proc = Bun.spawn(["bun", "src/server/index.ts"], {
    cwd: ROOT,
    env: serverEnv(port, dbPath),
    stdout: Bun.file(log),
    stderr: Bun.file(log),
  });
  const url = `http://127.0.0.1:${port}`;
  if (!(await untilHealthy(url, proc, Date.now() + 30_000))) {
    proc.kill();
    await proc.exited;
    const output = await Bun.file(log).text();
    rmSync(dir, { recursive: true, force: true });
    throw new Error(`o servidor de teste não subiu em ${url}:\n${output.slice(-2000)}`);
  }
  return {
    url,
    dbPath,
    stop: async () => {
      proc.kill();
      await proc.exited;
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/**
 * Um servidor e um navegador por arquivo; cada teste abre os contextos de que precisa. Os
 * contextos são fechados depois de cada teste.
 */
export function useApp(): App {
  const app = {} as App;
  let server: Server;
  const contexts: BrowserContext[] = [];
  // Um teste de navegador passa do limite padrão do bun (5 s) numa primeira carga fria.
  setDefaultTimeout(e2eTimeout(20_000));

  beforeAll(async () => {
    server = await startServer();
    app.url = server.url;
    app.dbPath = server.dbPath;
    app.browser = await chromium.launch({
      executablePath: chrome!,
      ignoreDefaultArgs: ["--hide-scrollbars"],
      headless: !headed,
      slowMo,
    });
  }, 60_000);

  afterEach(async () => {
    await Promise.all(contexts.splice(0).map((c) => c.close().catch(() => {})));
  });

  afterAll(async () => {
    await Promise.all(contexts.splice(0).map((c) => c.close().catch(() => {})));
    await app.browser?.close();
    await server?.stop();
  });

  app.context = async (width = 1280, height = 800) => {
    const context = await app.browser.newContext({
      baseURL: app.url,
      viewport: { width, height },
      locale: "pt-BR",
      timezoneId: "America/Sao_Paulo",
      // O app tem service worker; estes testes são sobre o app, não sobre o cache dele.
      serviceWorkers: "block",
    });
    // Um passo que não acontece falha nomeando o seletor, em vez de estourar o limite do teste.
    context.setDefaultTimeout(10_000);
    contexts.push(context);
    return context;
  };

  app.signInAsAdmin = async (context) => {
    const res = await context.request.post("/api/auth/login", { data: { token: TEST_TOKEN } });
    if (!res.ok()) throw new Error(`entrada de teste recusada: ${res.status()}`);
  };

  app.open = async (path = "/library", width) => {
    const page = await (await app.context(width)).newPage();
    await page.goto(path);
    return page;
  };

  return app;
}
