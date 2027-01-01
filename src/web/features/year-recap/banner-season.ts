// Quando o convite da retrospectiva aparece na tela inicial, e se a pessoa já o ocultou.

/** O primeiro e o último dia do convite (MM-DD): some a partir de 5 de janeiro. */
const FIRST_DAY = "12-01";
const LAST_DAY = "01-04";

/** `today` em YYYY-MM-DD. */
export function inBannerSeason(today: string): boolean {
  const day = today.slice(5);
  return day >= FIRST_DAY || day <= LAST_DAY;
}

const DISMISSED_KEY = "zerometro:year-recap-dismissed";

/** O ano da retrospectiva ocultada neste navegador: a do ano seguinte volta a aparecer. */
export function dismissedYear(): number | null {
  try {
    return Number(localStorage.getItem(DISMISSED_KEY)) || null;
  } catch {
    return null;
  }
}

export function dismissBanner(year: number) {
  try {
    localStorage.setItem(DISMISSED_KEY, String(year));
  } catch {
    // Sem armazenamento: fica oculto só até recarregar.
  }
}
