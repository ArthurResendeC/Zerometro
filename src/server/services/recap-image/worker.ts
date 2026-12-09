import { existsSync } from "node:fs";
import { join } from "node:path";
import type { RecapImageRenderer } from ".";
import type { LookTheme } from "./look";
import type { RecapWorkerRequest, RecapWorkerResponse } from "./recap-worker";

// As imagens do recap são desenhadas num Worker que só existe enquanto há imagem para fazer. O
// wasm do resvg cresce para rasterizar 1080×1920 e nunca devolve essa memória (~70 MB), e as
// fontes e capas ficam em cache: no processo principal, isso ficaria preso até o próximo deploy.
// Encerrado o worker depois de um tempo ocioso, a memória volta de verdade.

/** Sem pedidos por esse tempo, o worker é encerrado (o próximo pedido cria outro). */
const IDLE_MS = 60_000;

/** Em produção o worker é um entrypoint do bundle (scripts/build.ts); em dev, a fonte .ts. */
function workerPath(): string {
  const bundled = join(import.meta.dir, "recap-worker.js");
  return existsSync(bundled) ? bundled : join(import.meta.dir, "recap-worker.ts");
}

/** Omit distributivo: mantém cada variante do pedido. */
type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never;

type Pending = {
  resolve: (png: Uint8Array<ArrayBuffer>) => void;
  reject: (error: Error) => void;
};

/** Só o que o desenho usa: o tema efetivo pode trazer mais campos do que o worker precisa. */
const plainTheme = (theme?: LookTheme): LookTheme | undefined =>
  theme && { baseId: theme.baseId, mode: theme.mode, colors: theme.colors };

export function createWorkerRecapImageRenderer({
  idleMs = IDLE_MS,
  path = workerPath(),
}: { idleMs?: number; path?: string } = {}): RecapImageRenderer & {
  /** Se há um worker vivo agora (para testes e diagnóstico). */
  readonly alive: boolean;
  /** Encerra o worker já (shutdown do servidor). */
  close(): void;
} {
  let worker: Worker | null = null;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let nextId = 0;
  const pending = new Map<number, Pending>();

  function close() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    worker?.terminate();
    worker = null;
    for (const p of pending.values()) p.reject(new Error("Worker do recap encerrado"));
    pending.clear();
  }

  function spawn(): Worker {
    const w = new Worker(path);
    w.onmessage = ({ data }: MessageEvent<RecapWorkerResponse>) => {
      const p = pending.get(data.id);
      if (!p) return;
      pending.delete(data.id);
      if ("png" in data) p.resolve(data.png);
      else p.reject(new Error(data.error));
      if (pending.size === 0) idleTimer = setTimeout(close, idleMs);
    };
    // Um erro fora de um pedido (o worker caiu): falha o que estava em andamento e recomeça do zero.
    w.onerror = (event) => {
      event.preventDefault();
      console.error("[recap-worker]", event.message);
      close();
    };
    return w;
  }

  function request(message: WithoutId<RecapWorkerRequest>): Promise<Uint8Array<ArrayBuffer>> {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    worker ??= spawn();
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      worker!.postMessage({ ...message, id } as RecapWorkerRequest);
    });
  }

  return {
    render: (recap, format, theme) =>
      request({ kind: "render", recap, format, theme: plainTheme(theme) }),
    renderSlide: (recap, slide, theme) =>
      request({ kind: "slide", recap, slide, theme: plainTheme(theme) }),
    get alive() {
      return worker !== null;
    },
    close,
  };
}
