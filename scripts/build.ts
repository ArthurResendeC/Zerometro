// Build de produção: servidor + SPA (via HTML import) num único bundle em ./dist.
import { cpSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import tailwind from "bun-plugin-tailwind";
import {
  RECAP_ASSETS_DIR,
  RECAP_ASSET_SPECS,
  recapAssetSource,
} from "../src/server/services/recap-image/assets";

rmSync("./dist", { recursive: true, force: true });

// Id desta build: o aviso de "nova versão" compara o da página aberta com o do servidor (ver
// src/shared/build-id.ts). Com commit conhecido usa o SHA; senão, o horário do build.
const buildId = process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 12) || Date.now().toString(36);

const result = await Bun.build({
  // O processo filho das imagens do recap (src/server/services/recap-image/worker.ts) vira dist/recap-worker.js.
  entrypoints: ["./src/server/index.ts", "./src/server/services/recap-image/recap-worker.ts"],
  outdir: "./dist",
  root: "./src",
  // Tudo na raiz de dist/; em produção o servidor roda com cwd = dist/ (ver tarefa `start`).
  naming: { entry: "[name].[ext]" },
  target: "bun",
  publicPath: "/", // assets absolutos: deep links da SPA (/games/123) continuam funcionando
  splitting: true, // chunks por import() dinâmico (rotas lazy do cliente)
  minify: true,
  sourcemap: "linked",
  plugins: [tailwind],
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "process.env.ZEROMETRO_BUILD_ID": JSON.stringify(buildId),
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// Com splitting e publicPath "/", os imports estáticos entre chunks saem absolutos ("/chunk-x.js"):
// o navegador resolve, mas o `bun index.js` do servidor (e o worker) procuraria na raiz do disco.
// Relativos servem aos dois; os import() dinâmicos das rotas continuam absolutos.
await Promise.all(
  result.outputs
    .filter((o) => (o.kind === "chunk" || o.kind === "entry-point") && o.path.endsWith(".js"))
    .map(async (o) => {
      const code = await Bun.file(o.path).text();
      await Bun.write(
        o.path,
        code.replace(/(\bfrom|\bimport)\s*"\/(chunk-[a-z0-9]+\.js)"/g, '$1"./$2"'),
      );
    }),
);

// O servidor aplica as migrations no boot a partir de dist/migrations (import.meta.dir do bundle).
cpSync("./src/server/db/migrations", "./dist/migrations", { recursive: true });
// Arquivos do PWA com URL fixa (ícones do manifest, service worker, página offline): ver src/server/static.ts.
cpSync("./src/web/public", "./dist/public", { recursive: true });

// Fontes e wasm da imagem do recap: a imagem de produção não tem node_modules.
for (const spec of Object.values(RECAP_ASSET_SPECS)) {
  cpSync(recapAssetSource(spec), join("./dist", RECAP_ASSETS_DIR, basename(spec)));
}

for (const output of result.outputs) console.log(output.path);
console.log("dist/migrations");
console.log("dist/public");
console.log(`dist/${RECAP_ASSETS_DIR}`);
