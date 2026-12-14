import { env } from "./env";
import { createIsolatedRecapImageRenderer } from "./services/recap-image/worker";
import { createApp } from "./app";
import { createAuth, resolvePublicUrl, tokenProblem } from "./auth";
import { db } from "./db";
import { MIGRATIONS_FOLDER, runMigrations } from "./db/client";
import { createRootRoutes } from "./mcp/routes";
import { createAchievementCatalog } from "./services/achievements/catalog";
import { createFeedsService } from "./services/feeds";
import { createGamePagesService } from "./services/game-pages";
import { createIgdbFromEnv } from "./services/igdb";
import { startIgdbBackfill } from "./services/igdb/backfill-job";
import { createRetroAchievementsFromEnv } from "./services/retroachievements";
import { createServerPsn, startPsnKeepAlive } from "./services/psn";
import { startPsnSyncJob } from "./services/psn/sync";
import { createSteamFromEnv, createSteamGate } from "./services/steam";
import { startSteamSyncJob } from "./services/steam/sync-job";
import { createSteamUserFromEnv } from "./services/steam/user";
import { BUILD_ID } from "../shared/build-id";
import { PUBLIC_DIR, createLegacyRedirects, createPublicRoutes } from "./static";
import index from "../web/index.html";

const isProduction = env.NODE_ENV === "production";

// Configuração antes de tudo: um deploy que não sobe não pode ter migrado o banco.
const problem = tokenProblem(env.ZEROMETRO_TOKEN);
if (problem) {
  console.error(problem);
  process.exit(1);
}
let publicUrl: string;
try {
  publicUrl = resolvePublicUrl(env);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}

// Migrations no boot: na Railway o volume do SQLite só é montado quando o container sobe
// (não no build nem no pre-deploy). Uma réplica só, então não há corrida.
runMigrations(db, MIGRATIONS_FOLDER, env.TZ);

const auth = createAuth({
  token: env.ZEROMETRO_TOKEN!,
  sessionSecret: env.SESSION_SECRET,
  publicUrl,
  db,
});

const igdb = createIgdbFromEnv(db, env);
const clock = { now: () => new Date(), timeZone: env.TZ };
// Uma chave da Steam para a instância inteira: as listas de conquistas e as contas dos perfis
// dividem a mesma fila e o mesmo disjuntor.
const steamGate = createSteamGate();
// A PSN não tem chave no ambiente: o admin cola o NPSSO nos Ajustes (cifrado no banco).
const psn = createServerPsn(db, env.SESSION_SECRET || env.ZEROMETRO_TOKEN!);
const deps = {
  db,
  auth,
  igdb,
  feeds: createFeedsService({ db, igdb, clock }),
  gamePages: createGamePagesService({ db, igdb, clock }),
  achievements: createAchievementCatalog({
    db,
    clock,
    steam: createSteamFromEnv(env, steamGate),
    retroachievements: createRetroAchievementsFromEnv(env),
    psn,
  }),
  steamUser: createSteamUserFromEnv(env, steamGate),
  psn,
  // Num processo filho que sai quando ocioso: a memória do resvg (wasm), fontes e capas volta ao sistema.
  recapImages: createIsolatedRecapImageRenderer(),
  clock,
};
const app = createApp(deps);
const root = createRootRoutes(deps);

// Um único processo: API (Hono) em /api/*, MCP em /mcp, OAuth do MCP na raiz (/.well-known/*,
// /register, /authorize, /token), arquivos do PWA com URL fixa (ícones, /sw.js, /offline.html),
// o 301 dos endereços antigos em português e a SPA (HTML import do Bun) no resto.
const server = Bun.serve({
  port: env.PORT,
  // O padrão do Bun (10s) corta a resposta de quem espera mais (ex.: a tool do MCP que aguarda a
  // sincronização da Steam por até 20s). As tarefas longas rodam em segundo plano de qualquer jeito.
  idleTimeout: 60,
  routes: {
    // Id da build em execução: a página compara com o dela e avisa quando há versão nova.
    "/api/version": () =>
      Response.json({ build: BUILD_ID }, { headers: { "Cache-Control": "no-store" } }),
    "/api/*": (req) => app.fetch(req),
    "/mcp": root.mcp,
    ...root.oauth,
    "/.well-known/*": () => new Response("Not found", { status: 404 }),
    ...createPublicRoutes(PUBLIC_DIR),
    ...createLegacyRedirects(),
    "/*": index,
  },
  development: !isProduction && { hmr: true, console: true },
});

console.log(`Zerômetro rodando em ${server.url} (público: ${publicUrl})`);

// Horas da Steam viram sessões no dia certo mesmo sem abrir o app.
const stopSteamSync = startSteamSyncJob(db, clock, {
  catalog: deps.achievements,
  igdb,
  steamUser: deps.steamUser,
});

// Horas e troféus da PSN de meia em meia hora (as horas viram sessões no dia certo).
const stopPsnSync = startPsnSyncJob(db, clock, {
  catalog: deps.achievements,
  igdb,
  psn,
});

// O refresh token da PSN vence em 10 dias: renova sozinho enquanto o NPSSO valer.
const stopPsnKeepAlive = startPsnKeepAlive(psn);

// Jogos gravados antes de um campo novo do IGDB (temas, empresas, séries) são buscados de novo.
const stopIgdbBackfill = startIgdbBackfill(db, igdb);

// Deploy/restart: para de aceitar conexões e fecha o SQLite (checkpoint do WAL).
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, async () => {
    stopSteamSync();
    stopPsnKeepAlive();
    stopPsnSync();
    stopIgdbBackfill();
    deps.recapImages.close();
    await server.stop();
    db.$client.close();
    process.exit(0);
  });
}
