// O contraste do texto medido na tela: a cor de cada texto contra os pixels que ficaram atrás dele.
// Os tokens de um tema podem ter contraste e o texto sumir mesmo assim, quando o CSS do tema pinta
// outra coisa no fundo (um painel, um degradê, um vidro). Aqui vale o que foi pintado de verdade.
import sharp from "sharp";
import { contrast } from "@shared/theme-contrast";
import type { Locator } from "playwright-core";

export interface TextContrast {
  text: string;
  ratio: number;
}

const hex = (rgb: readonly number[]) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;

/** O contraste de cada texto dentro de `target`, contra a cor mediana do fundo dele. */
export async function textContrasts(target: Locator): Promise<TextContrast[]> {
  const texts = await target.evaluate((root) => {
    const origin = root.getBoundingClientRect();
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const found: { text: string; color: number[]; box: number[] }[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      if (!text || rect.width < 2 || rect.height < 2) continue;
      // O canvas resolve qualquer formato de cor (oklch, color-mix…) em RGBA.
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = getComputedStyle(node.parentElement!).color;
      canvas.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
      let alpha = a! / 255;
      for (let el = node.parentElement; el; el = el.parentElement)
        alpha *= Number(getComputedStyle(el).opacity);
      found.push({
        text,
        color: [r!, g!, b!, alpha],
        box: [rect.x - origin.x, rect.y - origin.y, rect.width, rect.height],
      });
    }
    return found;
  });
  // Só o fundo: sem as letras nem a sombra delas.
  const screenshot = await target.screenshot({
    style: "* { color: transparent !important; text-shadow: none !important; }",
    scale: "css",
  });
  const { data, info } = await sharp(screenshot)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return texts.map(({ text, color, box }) => {
    const [x, y, width, height] = box as [number, number, number, number];
    const channels: number[][] = [[], [], []];
    for (let py = Math.max(0, Math.round(y)); py < Math.min(info.height, y + height); py++)
      for (let px = Math.max(0, Math.round(x)); px < Math.min(info.width, x + width); px++)
        for (const [c, values] of channels.entries())
          values.push(data[(py * info.width + px) * 3 + c]!);
    const behind = channels.map((values) => values.toSorted((a, b) => a - b)[values.length >> 1]!);
    const alpha = color[3]!;
    const seen = behind.map((value, c) => color[c]! * alpha + value * (1 - alpha));
    return { text, ratio: contrast(hex(seen), hex(behind)) };
  });
}
