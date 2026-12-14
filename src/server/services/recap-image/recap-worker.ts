import type { Recap, RecapImageFormat } from "../../../shared/recap";
import type { RecapSlideId } from "../../../shared/recap-slides";
import { createRecapImageRenderer } from ".";
import type { LookTheme } from "./look";
import type { Locale } from "../../../shared/i18n";

// O lado de dentro do processo filho do recap (ver worker.ts): o renderer de verdade, com o wasm
// do resvg, o Satori, as fontes e o cache de capas. Tudo isso volta ao sistema quando o processo sai.

export type RecapWorkerRequest =
  | {
      id: number;
      kind: "render";
      recap: Recap;
      format: RecapImageFormat;
      theme?: LookTheme;
      locale?: Locale;
    }
  | {
      id: number;
      kind: "slide";
      recap: Recap;
      slide: RecapSlideId;
      theme?: LookTheme;
      locale?: Locale;
    };

export type RecapWorkerResponse =
  | { id: number; png: Uint8Array<ArrayBuffer> }
  | { id: number; error: string };

const renderer = createRecapImageRenderer();
const reply = (message: RecapWorkerResponse) => process.send!(message);

process.on("message", async (data: RecapWorkerRequest) => {
  try {
    const png =
      data.kind === "render"
        ? await renderer.render(data.recap, data.format, data.theme, data.locale)
        : await renderer.renderSlide(data.recap, data.slide, data.theme, data.locale);
    reply({ id: data.id, png });
  } catch (error) {
    reply({ id: data.id, error: error instanceof Error ? error.message : String(error) });
  }
});

// O servidor saiu (ou fechou o canal): não fica processo órfão.
process.on("disconnect", () => process.exit(0));
