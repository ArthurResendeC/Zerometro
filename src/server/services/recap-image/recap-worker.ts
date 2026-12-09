/// <reference lib="webworker" />
import type { Recap, RecapImageFormat } from "../../../shared/recap";
import type { RecapSlideId } from "../../../shared/recap-slides";
import { createRecapImageRenderer } from ".";
import type { LookTheme } from "./look";

// O lado de dentro do worker do recap (ver worker.ts): o renderer de verdade, com o wasm do resvg,
// o Satori, as fontes e o cache de capas. Tudo isso some quando o worker é encerrado.

export type RecapWorkerRequest =
  | { id: number; kind: "render"; recap: Recap; format: RecapImageFormat; theme?: LookTheme }
  | { id: number; kind: "slide"; recap: Recap; slide: RecapSlideId; theme?: LookTheme };

export type RecapWorkerResponse =
  | { id: number; png: Uint8Array<ArrayBuffer> }
  | { id: number; error: string };

declare const self: Worker;

const renderer = createRecapImageRenderer();

self.onmessage = async ({ data }: MessageEvent<RecapWorkerRequest>) => {
  try {
    const png =
      data.kind === "render"
        ? await renderer.render(data.recap, data.format, data.theme)
        : await renderer.renderSlide(data.recap, data.slide, data.theme);
    self.postMessage({ id: data.id, png } satisfies RecapWorkerResponse, [png.buffer]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    self.postMessage({ id: data.id, error: message } satisfies RecapWorkerResponse);
  }
};
