// Texto cortado ou encavalado, medido no DOM (sem comparar imagens). Cada letra vira a caixa onde
// há tinta: na horizontal, o avanço dela (o retângulo do caractere); na vertical, a altura que o
// glifo ocupa de verdade naquela fonte (measureText do canvas), a partir da linha de base. A caixa
// da fonte sozinha engana: a Thin Sans reserva espaço de acento e descendente que quase nunca tem
// tinta. Um problema é
//   - a tinta de letras de linhas diferentes se tocando (a fonte não cabe na altura de linha), ou
//   - tinta fora da área visível (a moldura, ou um pai com overflow escondido).
// Texto cortado de propósito (reticências e line-clamp) vale só pela parte que aparece.
import type { Locator } from "playwright-core";

export type TextProblem = { kind: "overlap" | "clipped"; text: string; detail: string };

/** Os problemas de texto dentro de `root` (vazio quando está tudo legível). */
export function textProblems(root: Locator): Promise<TextProblem[]> {
  return root.evaluate((rootEl) => {
    type Box = { top: number; bottom: number; left: number; right: number };
    type Glyph = Box & { char: string; line: string; text: string };
    const problems: { kind: "overlap" | "clipped"; text: string; detail: string }[] = [];
    // Dentro do evaluate: a função vai inteira para o navegador e não enxerga o módulo.
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const px = (n: number) => Math.round(n * 10) / 10;
    const stop = rootEl.parentElement;

    const isHidden = (el: Element) => {
      for (let node: Element | null = el; node && node !== stop; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          Number(style.opacity) === 0
        )
          return true;
        if (node.classList.contains("sr-only")) return true;
      }
      return false;
    };

    /** Cortado de propósito: reticências numa linha ou line-clamp. */
    const intentionallyClipped = (el: Element) => {
      for (let node: Element | null = el; node && node !== stop; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.textOverflow === "ellipsis" || style.webkitLineClamp !== "none") return true;
      }
      return false;
    };

    /** A área visível de `el`: a da raiz, encolhida por cada pai com overflow escondido. */
    const visibleBox = (el: Element): Box => {
      const r = rootEl.getBoundingClientRect();
      let box: Box = { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
      for (let node: Element | null = el; node && node !== rootEl; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const n = node.getBoundingClientRect();
        box = {
          top: style.overflowY === "visible" ? box.top : Math.max(box.top, n.top),
          bottom: style.overflowY === "visible" ? box.bottom : Math.min(box.bottom, n.bottom),
          left: style.overflowX === "visible" ? box.left : Math.max(box.left, n.left),
          right: style.overflowX === "visible" ? box.right : Math.min(box.right, n.right),
        };
      }
      return box;
    };

    const canvas = document.createElement("canvas").getContext("2d")!;
    const inkCache = new Map<string, { top: number; bottom: number; box: number }>();
    /** Onde há tinta no caractere, a partir do topo da caixa da fonte, em px. */
    const inkOf = (char: string, font: string) => {
      const key = `${font}|${char}`;
      let ink = inkCache.get(key);
      if (!ink) {
        canvas.font = font;
        const m = canvas.measureText(char);
        ink = {
          top: m.fontBoundingBoxAscent - m.actualBoundingBoxAscent,
          bottom: m.fontBoundingBoxAscent + m.actualBoundingBoxDescent,
          box: m.fontBoundingBoxAscent + m.fontBoundingBoxDescent,
        };
        inkCache.set(key, ink);
      }
      return ink;
    };

    const glyphs: Glyph[] = [];
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let nodeIndex = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      nodeIndex++;
      const content = node.textContent ?? "";
      const el = node.parentElement;
      if (!content.trim() || !el || isHidden(el)) continue;
      const { font } = getComputedStyle(el);
      const label = content.trim().slice(0, 60);
      const area = visibleBox(el);
      const clipOk = intentionallyClipped(el);
      const range = document.createRange();
      let clippedReported = false;
      for (let i = 0; i < content.length; i++) {
        const char = content[i]!;
        if (!char.trim()) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getClientRects()[0];
        if (!rect || rect.width < 0.5 || rect.height < 0.5) continue;
        // A caixa do caractere tem a altura da fonte; a tinta fica na faixa que o canvas mediu.
        const ink = inkOf(char, font);
        const scale = ink.box > 0 ? rect.height / ink.box : 1;
        const glyph: Glyph = {
          top: rect.top + ink.top * scale,
          bottom: rect.top + ink.bottom * scale,
          left: rect.left,
          right: rect.right,
          char,
          // A linha do caractere: o texto e a altura da caixa dele (letras da mesma linha não colidem).
          line: `${nodeIndex}@${Math.round(rect.top)}`,
          text: label,
        };
        if (glyph.bottom - glyph.top < 0.5) continue;
        const outside = [
          glyph.top < area.top - 0.5 && `topo ${px(area.top - glyph.top)}px`,
          glyph.bottom > area.bottom + 0.5 && `base ${px(glyph.bottom - area.bottom)}px`,
          glyph.left < area.left - 0.5 && `esquerda ${px(area.left - glyph.left)}px`,
          glyph.right > area.right + 0.5 && `direita ${px(glyph.right - area.right)}px`,
        ].filter(Boolean);
        if (outside.length > 0 && !clipOk && !clippedReported) {
          // Uma vez por texto: a primeira letra fora já diz o quanto ele passou.
          clippedReported = true;
          problems.push({
            kind: "clipped",
            text: label,
            detail: `"${char}" sai da área: ${outside.join(", ")}`,
          });
        }
        // Escondido de propósito (depois das reticências, além do line-clamp): não aparece.
        if (outside.length > 0 && clipOk) continue;
        glyphs.push(glyph);
      }
    }

    // Uma colisão por par de linhas basta para apontar o problema.
    const reported = new Set<string>();
    for (let i = 0; i < glyphs.length; i++) {
      for (let j = i + 1; j < glyphs.length; j++) {
        const a = glyphs[i]!;
        const b = glyphs[j]!;
        if (a.line === b.line) continue;
        const horizontal = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const vertical = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        // Um pixel de folga na vertical: a caixa medida arredonda a tinta para cima, e nas fontes
        // pixeladas um pixel do desenho passa de um pixel de tela (1,25px na Thin Sans de 10px).
        // Cruzar até 1px é a medida, não letra encostando.
        if (horizontal <= 0.5 || vertical <= 1) continue;
        const pair = [a.line, b.line].toSorted().join("|");
        if (reported.has(pair)) continue;
        reported.add(pair);
        problems.push({
          kind: "overlap",
          text: a.text === b.text ? a.text : `${a.text} × ${b.text}`,
          detail: `"${a.char}" e "${b.char}" se tocam em ${px(vertical)}px`,
        });
      }
    }
    return problems;
  });
}
