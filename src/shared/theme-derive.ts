import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";
import { contrast } from "./theme-contrast";
import { normalizeHex } from "./theme-css";
import { type SeedName, seedNames, type ThemeSeeds } from "./theme-schema";

export { type SeedName, seedNames, type ThemeSeeds, themeSeedsSchema } from "./theme-schema";

// Modo "sementes" do editor (e do MCP): o criador escolhe poucas cores e o resto sai da base.
// Cada token segue uma semente e anda o mesmo tanto que ela andou (em OKLab, onde distância é
// percepção): se o fundo da base escureceu 10%, as áreas apagadas, que seguem o fundo, também.
// Assim as relações da base (sombras, realces, a escala do mapa de calor) continuam valendo.
// Status, notas e gráficos não seguem semente nenhuma: têm significado e ficam como na base.

/** O nome de uma semente no editor, no idioma pedido. */
export const seedLabel = (seed: SeedName, locale: Locale = DEFAULT_LOCALE) =>
  sharedText("themeTokens", locale)(`seed.${seed}`);

/** O token de onde cada semente sai na base. */
const seedTokens: Record<SeedName, string> = {
  background: "--background",
  card: "--card",
  foreground: "--foreground",
  primary: "--primary",
  border: "--border",
};

/** Que semente cada token segue (os `--fx-*` seguem a mais próxima). */
const anchors: Record<string, SeedName> = {
  "--background": "background",
  "--pixel-shadow": "background",
  "--heat-0": "background",
  "--card": "card",
  "--popover": "card",
  "--secondary": "card",
  "--muted": "card",
  "--accent": "card",
  "--foreground": "foreground",
  "--card-foreground": "foreground",
  "--popover-foreground": "foreground",
  "--secondary-foreground": "foreground",
  "--muted-foreground": "foreground",
  "--accent-foreground": "foreground",
  "--primary": "primary",
  "--primary-shade": "primary",
  "--heat-1": "primary",
  "--heat-2": "primary",
  "--heat-3": "primary",
  "--heat-4": "primary",
  "--border": "border",
  "--input": "border",
  "--ring": "border",
};

/** Sempre mais escuros que a cor que seguem (num tema claro também). */
const shadows = new Set(["--pixel-shadow", "--primary-shade"]);

type Lab = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function hexToOklab(hex: string): Lab {
  const h = normalizeHex(hex);
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(Number.parseInt(h.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r! + 0.5363325363 * g! + 0.0514459929 * b!);
  const m = Math.cbrt(0.2119034982 * r! + 0.6806995451 * g! + 0.1073969566 * b!);
  const s = Math.cbrt(0.0883024619 * r! + 0.2817188376 * g! + 0.6299787005 * b!);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToHex([L, a, b]: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return `#${rgb
    .map((c) =>
      Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, c))))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

const distance = (p: Lab, q: Lab) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/** O mais perto de `hex` (só mexendo na luminosidade, para um lado) que contrasta `min` com `bg`. */
function searchLightness(hex: string, bg: string, min: number, darker: boolean): string | null {
  const [l, a, b] = hexToOklab(hex);
  const end = oklabToHex([darker ? 0 : 1, a, b]);
  if (contrast(end, bg) < min) return null;
  let [near, far] = [l, darker ? 0 : 1];
  for (let i = 0; i < 24; i++) {
    const mid = (near + far) / 2;
    if (contrast(oklabToHex([mid, a, b]), bg) >= min) far = mid;
    else near = mid;
  }
  return oklabToHex([far, a, b]);
}

/**
 * Ajusta só a luminosidade de `hex` até contrastar pelo menos `min` com cada cor de `against` (o
 * tom fica). Tenta primeiro o lado oposto ao do fundo; se não der, o outro; se nenhum der, fica
 * com o que contrastar mais.
 */
function keepContrast(hex: string, against: string[], min: number): string {
  const worst = (c: string) => Math.min(...against.map((bg) => contrast(c, bg)));
  if (worst(hex) >= min) return hex;
  const darkerFirst = Math.max(...against.map((bg) => hexToOklab(bg)[0])) > 0.6;
  let best = hex;
  for (const darker of [darkerFirst, !darkerFirst]) {
    let candidate: string | null = hex;
    for (const bg of against) candidate = candidate && searchLightness(candidate, bg, min, darker);
    if (candidate && worst(candidate) >= min) return candidate;
    const end = oklabToHex([darker ? 0 : 1, ...hexToOklab(hex).slice(1)] as Lab);
    if (worst(end) > worst(best)) best = end;
  }
  return best;
}

/**
 * As cores completas a partir da base e das sementes. Cada token segue a sua semente; se o tema
 * inverte (fundo escuro vira claro, ou o contrário), a distância de luminosidade até a semente é
 * espelhada, para as sombras continuarem mais escuras que o fundo num tema claro. Semente que não
 * veio segue o fundo. As cores com significado (status, perigo, moedas…) só mudam de luminosidade,
 * e só o necessário para manter o contraste que tinham com o fundo. O texto sobre a cor principal
 * vira o que mais contrasta com ela: o texto ou o fundo do tema.
 */
export function deriveColors(
  base: Record<string, string>,
  seeds: ThemeSeeds,
): Record<string, string> {
  const baseLab = (name: SeedName) => hexToOklab(base[seedTokens[name]]!);
  const bgFrom = baseLab("background");
  const bgTo = seeds.background ? hexToOklab(seeds.background) : bgFrom;
  const fgFrom = baseLab("foreground");
  const baseDark = bgFrom[0] < fgFrom[0];
  const fgGiven = seeds.foreground ? hexToOklab(seeds.foreground)[0] : null;
  // Inverte quando o fundo novo passa do texto (o dado, ou o da base se não veio).
  const flip = baseDark ? bgTo[0] > (fgGiven ?? 0.5) : bgTo[0] < (fgGiven ?? 0.5);
  const sign = flip ? -1 : 1;

  /** Leva `lab` para perto de `to` como estava de `from` (sombras não espelham: seguem escuras). */
  const follow = (lab: Lab, from: Lab, to: Lab, mirror = true): Lab => [
    mirror ? to[0] + sign * (lab[0] - from[0]) : to[0] - Math.abs(lab[0] - from[0]),
    lab[1] + (to[1] - from[1]),
    lab[2] + (to[2] - from[2]),
  ];

  const anchorsAt = new Map<SeedName, { from: Lab; to: Lab }>();
  for (const name of seedNames) {
    const from = baseLab(name);
    const given = seeds[name];
    let to: Lab;
    if (given) to = hexToOklab(given);
    else if (name === "background") to = from;
    else to = follow(from, bgFrom, bgTo);
    anchorsAt.set(name, { from, to });
  }
  const nearest = (lab: Lab): SeedName =>
    seedNames.reduce((best, name) =>
      distance(lab, anchorsAt.get(name)!.from) < distance(lab, anchorsAt.get(best)!.from)
        ? name
        : best,
    );

  const changed = seedNames.some((name) => seeds[name]);
  const out: Record<string, string> = {};
  const pairs: string[] = [];
  for (const [token, value] of Object.entries(base)) {
    if (!changed) {
      out[token] = normalizeHex(value);
      continue;
    }
    // O texto de uma cor com par (--status-x-foreground) é resolvido depois, contra o par.
    const partner = token.endsWith("-foreground") ? token.slice(0, -"-foreground".length) : null;
    if (partner && partner in base && !anchors[token]) {
      pairs.push(token);
      continue;
    }
    const lab = hexToOklab(value);
    const anchor = anchors[token] ?? (token.startsWith("--fx-") ? nearest(lab) : undefined);
    if (anchor) {
      const given = seeds[anchor];
      const { from, to } = anchorsAt.get(anchor)!;
      out[token] =
        given && token === seedTokens[anchor]
          ? normalizeHex(given)
          : oklabToHex(follow(lab, from, to, !shadows.has(token)));
    } else {
      // Com significado: o tom fica; a luminosidade, só o bastante para continuar visível.
      const was = Math.min(
        contrast(value, base["--background"]!),
        contrast(value, base["--card"]!),
      );
      const surfaces = [
        oklabToHex(anchorsAt.get("background")!.to),
        oklabToHex(anchorsAt.get("card")!.to),
      ];
      out[token] = keepContrast(normalizeHex(value), surfaces, Math.min(was, 4.5));
    }
  }
  for (const token of pairs) {
    const partner = token.slice(0, -"-foreground".length);
    const was = contrast(base[token]!, base[partner]!);
    out[token] = keepContrast(normalizeHex(base[token]!), [out[partner]!], Math.min(was, 4.5));
  }
  if (seeds.primary) {
    const primary = out["--primary"]!;
    const [a, b] = [out["--foreground"]!, out["--background"]!];
    out["--primary-foreground"] = contrast(a, primary) >= contrast(b, primary) ? a : b;
  }
  return out;
}

/** As sementes que a base tem hoje (o ponto de partida do editor). */
export function seedsOf(colors: Record<string, string>): Record<SeedName, string> {
  return Object.fromEntries(seedNames.map((name) => [name, colors[seedTokens[name]]!])) as Record<
    SeedName,
    string
  >;
}
