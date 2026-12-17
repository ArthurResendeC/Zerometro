import type { Recap, RecapImageFormat } from "../../../shared/recap";
import { type RecapSlideId, recapSlides } from "../../../shared/recap-slides";
import { NotFoundError } from "../../errors";
import type { UserScope } from "../infra/context";
import { getSettings } from "../settings";
import { canUseTheme, getTheme } from "../themes";
import type { LookTheme } from "./look";
import { type Locale, msg } from "../../../shared/i18n";
import type { YearRecap, YearRecapImageSlideId } from "../../../shared/year-recap";
import { yearRecapSlides } from "../../../shared/year-recap-text";

// O que o servidor usa das imagens do recap, sem carregar o desenho: o Satori (com o yoga em wasm)
// e os layouts só são importados no processo filho (recap-worker.ts) e nos testes. Importar o
// index.tsx daqui custaria ~20–35 MB no processo principal sem desenhar nada.

export interface RecapImageRenderer {
  /** A imagem geral do recap; sem tema, a do Cartucho. */
  render(
    recap: Recap,
    format: RecapImageFormat,
    theme?: LookTheme,
    locale?: Locale,
  ): Promise<Uint8Array<ArrayBuffer>>;
  /** Um slide do recap, em stories (9:16). */
  renderSlide(
    recap: Recap,
    slide: RecapSlideId,
    theme?: LookTheme,
    locale?: Locale,
  ): Promise<Uint8Array<ArrayBuffer>>;
  /** A imagem geral da retrospectiva do ano. */
  renderYear(
    recap: YearRecap,
    format: RecapImageFormat,
    theme?: LookTheme,
    locale?: Locale,
  ): Promise<Uint8Array<ArrayBuffer>>;
  /** Um slide da retrospectiva do ano, em stories (9:16). */
  renderYearSlide(
    recap: YearRecap,
    slide: YearRecapImageSlideId,
    theme?: LookTheme,
    locale?: Locale,
  ): Promise<Uint8Array<ArrayBuffer>>;
}

/**
 * O tema das imagens: o pedido (o que está na tela, que pode ser uma prévia), se o perfil puder
 * usá-lo; senão, o dos ajustes. Um tema que sumiu do banco cai no Cartucho (sem tema).
 */
export function recapImageTheme(scope: UserScope, requested?: string): LookTheme | undefined {
  const id = requested && canUseTheme(scope, requested) ? requested : getSettings(scope).themeId;
  return getTheme(scope.db, id);
}

/** A imagem pedida: a de um slide (que precisa existir nesse recap) ou a geral, no formato. */
export function renderRecapImage(
  renderer: RecapImageRenderer,
  recap: Recap,
  {
    format,
    slide,
    theme,
    locale,
  }: { format: RecapImageFormat; slide?: RecapSlideId; theme?: LookTheme; locale?: Locale },
): Promise<Uint8Array<ArrayBuffer>> {
  if (!slide) return renderer.render(recap, format, theme, locale);
  // Um slide sem dados no período não aparece no recap: também não vira imagem.
  if (!recapSlides(recap).includes(slide)) {
    throw new NotFoundError(msg("recap.slideNotFound", { slide }));
  }
  return renderer.renderSlide(recap, slide, theme, locale);
}

/** A imagem da retrospectiva: a de um slide (que precisa existir nesse ano) ou a geral. */
export function renderYearRecapImage(
  renderer: RecapImageRenderer,
  recap: YearRecap,
  {
    format,
    slide,
    theme,
    locale,
  }: {
    format: RecapImageFormat;
    slide?: YearRecapImageSlideId;
    theme?: LookTheme;
    locale?: Locale;
  },
): Promise<Uint8Array<ArrayBuffer>> {
  if (!slide) return renderer.renderYear(recap, format, theme, locale);
  if (!yearRecapSlides(recap).includes(slide)) {
    throw new NotFoundError(msg("yearRecap.slideNotFound", { slide }));
  }
  return renderer.renderYearSlide(recap, slide, theme, locale);
}
