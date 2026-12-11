import { describe, expect, test } from "bun:test";
import { join } from "node:path";

// O desenho do recap (Satori com o yoga em wasm, resvg, layouts) só pode ser carregado no processo
// filho: no processo principal custaria ~20–35 MB sem desenhar nada. As rotas e o MCP importam de
// ./api; um import de "services/recap-image" (o index.tsx) traria tudo de volta.

const SERVER = join(import.meta.dir, "../../../../src/server");
const HEAVY = ["node_modules/satori/", "node_modules/@resvg/", "recap-image/index.tsx"];

describe("bundle do servidor", () => {
  test("o processo principal não carrega o desenho do recap", async () => {
    const result = await Bun.build({
      entrypoints: [join(SERVER, "app.ts"), join(SERVER, "mcp/routes.ts")],
      target: "bun",
      metafile: true,
      throw: true,
    });
    const inputs = Object.keys(result.metafile!.inputs);
    const heavy = inputs.filter((file) => HEAVY.some((h) => file.includes(h)));
    expect(heavy).toEqual([]);
  }, 30_000);
});
