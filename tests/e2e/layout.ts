// Conferências de layout que um print não garante e um DOM falso não mede: o que sai da largura de
// um bloco (e vira rolagem de lado) e os controles que a pessoa não alcança (fora da tela ou
// cobertos por outra coisa). Os resultados são frases, para o `toEqual([])` mostrar o que quebrou.
import type { Locator, Page } from "playwright-core";

/** O que passa da largura de `root`: a rolagem de lado dele e cada elemento que sai pelas bordas. */
export function overflowX(root: Locator): Promise<string[]> {
  return root.evaluate((rootEl) => {
    const found: string[] = [];
    const box = rootEl.getBoundingClientRect();
    const reported: Element[] = [];
    if (rootEl.scrollWidth > rootEl.clientWidth + 1)
      found.push(`rola de lado: ${rootEl.scrollWidth}px de conteúdo em ${rootEl.clientWidth}px`);
    for (const el of rootEl.querySelectorAll("*")) {
      // Só para leitores de tela: o recorte de 1px fica onde o navegador quiser.
      if (el.closest(".sr-only")) continue;
      // Um por ramo: os filhos de quem já saiu saem junto.
      if (reported.some((parent) => parent.contains(el))) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.left >= box.left - 1 && r.right <= box.right + 1) continue;
      reported.push(el);
      const text = (el.textContent ?? "").trim().slice(0, 40);
      found.push(
        `<${el.tagName.toLowerCase()}> "${text}" vai de ${Math.round(r.left)} a ${Math.round(r.right)}px (a caixa vai de ${Math.round(box.left)} a ${Math.round(box.right)}px)`,
      );
      if (found.length >= 8) break;
    }
    return found;
  });
}

/**
 * Os controles de `controls` (nome → localizador) que a pessoa não alcança: fora da tela, no todo ou
 * em parte, ou com outra coisa por cima do meio deles.
 */
export async function unreachable(page: Page, controls: [string, Locator][]): Promise<string[]> {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("a página não tem viewport");
  // Só leitura: os controles são conferidos juntos.
  const problems = await Promise.all(
    controls.map(async ([name, control]) => {
      await control.waitFor();
      const problem = await control.evaluate((el, { width, height }) => {
        const r = el.getBoundingClientRect();
        if (r.left < 0 || r.top < 0 || r.right > width || r.bottom > height) {
          const [left, top, right, bottom] = [r.left, r.top, r.right, r.bottom].map(Math.round);
          return `fora da tela ${width}×${height}: vai de (${left}, ${top}) a (${right}, ${bottom})`;
        }
        // Desabilitado não recebe o ponteiro (pointer-events: none): está na tela, e só.
        if (el.matches(":disabled")) return null;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (hit && (hit === el || el.contains(hit))) return null;
        return `coberto por <${hit?.tagName.toLowerCase() ?? "nada"}> "${(hit?.textContent ?? "").trim().slice(0, 30)}"`;
      }, viewport);
      return problem && `${name}: ${problem}`;
    }),
  );
  return problems.filter((problem): problem is string => problem !== null);
}
