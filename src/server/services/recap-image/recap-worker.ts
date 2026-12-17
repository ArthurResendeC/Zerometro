import type { Recap, RecapImageFormat } from "../../../shared/recap";
import type { RecapSlideId } from "../../../shared/recap-slides";
import { createRecapImageRenderer } from ".";
import type { LookTheme } from "./look";
import type { Locale } from "../../../shared/i18n";
import type { YearRecap, YearRecapImageSlideId } from "../../../shared/year-recap";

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
    }
  | {
      id: number;
      kind: "year";
      recap: YearRecap;
      format: RecapImageFormat;
      theme?: LookTheme;
      locale?: Locale;
    }
  | {
      id: number;
      kind: "yearSlide";
      recap: YearRecap;
      slide: YearRecapImageSlideId;
      theme?: LookTheme;
      locale?: Locale;
    };

export type RecapWorkerResponse =
  | { id: number; png: Uint8Array<ArrayBuffer> }
  | { id: number; error: string };

const renderer = createRecapImageRenderer();
const reply = (message: RecapWorkerResponse) => process.send!(message);

function draw(data: RecapWorkerRequest) {
  switch (data.kind) {
    case "render":
      return renderer.render(data.recap, data.format, data.theme, data.locale);
    case "slide":
      return renderer.renderSlide(data.recap, data.slide, data.theme, data.locale);
    case "year":
      return renderer.renderYear(data.recap, data.format, data.theme, data.locale);
    case "yearSlide":
      return renderer.renderYearSlide(data.recap, data.slide, data.theme, data.locale);
  }
}

process.on("message", async (data: RecapWorkerRequest) => {
  try {
    const png = await draw(data);
    reply({ id: data.id, png });
  } catch (error) {
    reply({ id: data.id, error: error instanceof Error ? error.message : String(error) });
  }
});

// O servidor saiu (ou fechou o canal): não fica processo órfão.
process.on("disconnect", () => process.exit(0));
