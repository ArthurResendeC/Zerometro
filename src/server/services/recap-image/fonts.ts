import type { Font } from "satori";
import { readRecapAsset, RECAP_ASSET_SPECS } from "./assets";
import { fontKey, type ThemeFont } from "./look";

// As fontes dos temas para o Satori. Quase todas vêm do Google Fonts (as mesmas que a web carrega
// pelo `fontsHref` do tema): pedida sem User-Agent de navegador, a API devolve TTF, que o Satori lê
// (WOFF2 ele não lê). Só famílias da tabela de `look.ts` chegam aqui, nunca texto do usuário.
// Ficam em memória; uma que falhar volta para a do Cartucho e só é tentada de novo mais tarde.

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

/** Fontes que moram no repo (não estão no Google Fonts). */
const LOCAL_FONTS: Record<string, string> = { "Thin Sans": RECAP_ASSET_SPECS.thinSans };

/** Depois de uma falha (Google fora do ar, por exemplo), espera isso antes de tentar de novo. */
const RETRY_AFTER_MS = 10 * 60_000;

const GSTATIC_TTF = /url\((https:\/\/fonts\.gstatic\.com\/[^)\s]+\.ttf)\)/;

export function googleFontCssUrl({ family, weight }: ThemeFont): string {
  const name = family.replaceAll(" ", "+");
  return `https://fonts.googleapis.com/css2?family=${name}${weight === 400 ? "" : `:wght@${weight}`}`;
}

export type ThemeFontLoader = (font: ThemeFont) => Promise<Font | null>;

export function createThemeFontLoader({
  fetch,
  timeoutMs,
}: {
  fetch: FetchFn;
  timeoutMs: number;
}): ThemeFontLoader {
  const cache = new Map<string, Promise<Font | null>>();
  const failedAt = new Map<string, number>();

  async function download(font: ThemeFont): Promise<ArrayBuffer | null> {
    const local = LOCAL_FONTS[font.family];
    if (local) return readRecapAsset(local);
    const css = await fetch(googleFontCssUrl(font), { signal: AbortSignal.timeout(timeoutMs) });
    if (!css.ok) return null;
    const url = GSTATIC_TTF.exec(await css.text())?.[1];
    if (!url) return null;
    const file = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return file.ok ? file.arrayBuffer() : null;
  }

  return (font) => {
    const key = fontKey(font);
    const failed = failedAt.get(key);
    if (failed !== undefined && Date.now() - failed < RETRY_AFTER_MS) return Promise.resolve(null);
    let loading = cache.get(key);
    if (!loading) {
      loading = download(font)
        .catch(() => null)
        .then((data): Font | null => {
          if (data) return { name: font.family, data, weight: font.weight as Font["weight"] };
          cache.delete(key);
          failedAt.set(key, Date.now());
          return null;
        });
      cache.set(key, loading);
    }
    return loading;
  };
}
