import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Subprocess } from "bun";
import type { RecapImageRenderer } from "./api";
import type { LookTheme } from "./look";
import type { RecapWorkerRequest, RecapWorkerResponse } from "./recap-worker";

// As imagens do recap são desenhadas num processo filho que só existe enquanto há imagem para
// fazer. O wasm do resvg cresce para rasterizar 1080×1920 e nunca devolve essa memória, e fontes e
// capas ficam em cache. Num Worker (thread), o alocador do processo principal segurava ~90 MB
// mesmo depois de encerrado; um processo que sai devolve tudo ao sistema.

/** Sem pedidos por esse tempo, o processo é encerrado (o próximo pedido cria outro). */
const IDLE_MS = 60_000;

/** Em produção o filho é um entrypoint do bundle (scripts/build.ts); em dev, a fonte .ts. */
function childScript(): string {
  const bundled = join(import.meta.dir, "recap-worker.js");
  return existsSync(bundled) ? bundled : join(import.meta.dir, "recap-worker.ts");
}

/** Omit distributivo: mantém cada variante do pedido. */
type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never;

type Pending = {
  resolve: (png: Uint8Array<ArrayBuffer>) => void;
  reject: (error: Error) => void;
};

/** Só o que o desenho usa: o tema efetivo pode trazer mais campos do que o filho precisa. */
const plainTheme = (theme?: LookTheme): LookTheme | undefined =>
  theme && { baseId: theme.baseId, mode: theme.mode, colors: theme.colors };

export function createIsolatedRecapImageRenderer({
  idleMs = IDLE_MS,
  script = childScript(),
}: { idleMs?: number; script?: string } = {}): RecapImageRenderer & {
  /** Se há um processo filho vivo agora (para testes e diagnóstico). */
  readonly alive: boolean;
  /** Encerra o filho já (shutdown do servidor). */
  close(): void;
} {
  let child: Subprocess | null = null;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let nextId = 0;
  const pending = new Map<number, Pending>();

  function failPending(reason: string) {
    for (const p of pending.values()) p.reject(new Error(reason));
    pending.clear();
  }

  function close() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    const current = child;
    child = null;
    current?.kill();
    failPending("Processo do recap encerrado");
  }

  function spawn(): Subprocess {
    const proc = Bun.spawn([process.execPath, script], {
      // structured clone: o PNG chega como Uint8Array, sem passar por base64/JSON.
      serialization: "advanced",
      stdio: ["ignore", "inherit", "inherit"],
      ipc(message: RecapWorkerResponse) {
        const p = pending.get(message.id);
        if (!p) return;
        pending.delete(message.id);
        if ("png" in message) p.resolve(message.png);
        else p.reject(new Error(message.error));
        if (pending.size === 0 && child === proc) idleTimer = setTimeout(close, idleMs);
      },
      onExit(_proc, exitCode, signal) {
        // Saiu sem ser pedido (caiu): falha o que estava em andamento; o próximo pedido cria outro.
        if (child !== proc) return;
        console.error("[recap-worker] saiu", { exitCode, signal });
        child = null;
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = null;
        failPending("Processo do recap caiu");
      },
    });
    return proc;
  }

  function request(message: WithoutId<RecapWorkerRequest>): Promise<Uint8Array<ArrayBuffer>> {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    child ??= spawn();
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      child!.send({ ...message, id });
    });
  }

  return {
    render: (recap, format, theme, locale) =>
      request({ kind: "render", recap, format, theme: plainTheme(theme), locale }),
    renderSlide: (recap, slide, theme, locale) =>
      request({ kind: "slide", recap, slide, theme: plainTheme(theme), locale }),
    renderYear: (recap, format, theme, locale) =>
      request({ kind: "year", recap, format, theme: plainTheme(theme), locale }),
    renderYearSlide: (recap, slide, theme, locale) =>
      request({ kind: "yearSlide", recap, slide, theme: plainTheme(theme), locale }),
    get alive() {
      return child !== null;
    },
    close,
  };
}
