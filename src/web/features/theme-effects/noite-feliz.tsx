import { useEffect } from "react";
import type { ThemeEffectProps } from "./theme-effects";
import { Snowfall } from "./snowfall";

// O efeito do Noite Feliz: a neve que acumula (snowfall.tsx), um fio de pisca-pisca em cada canto
// de cima, pendurado na borda do cabeçalho, e uma mini-árvore no canto de baixo à direita, em pé na
// neve (data-snow-anchor: a neve diz em --fx-ground a altura do monte embaixo dela). Nada aqui pega
// clique. As luzes piscam em CSS (noite-feliz.css); com "reduzir movimento" ficam acesas e paradas.

/** As cores das lâmpadas, em sequência: as do tema (um derivado com outras cores muda junto). */
const BULB_COLORS = ["var(--primary)", "var(--fx-gold)", "var(--chart-3)", "var(--info)"];

const GARLAND_WIDTH = 280;
const GARLAND_HEIGHT = 56;
/** Dois festões: cada um com o começo, o ponto de controle (a barriga) e o fim. */
const SWAGS = [
  [
    [0, 2],
    [70, 42],
    [140, 4],
  ],
  [
    [140, 4],
    [212, 36],
    [284, 0],
  ],
] as const;
const BULBS_PER_SWAG = 6;

interface Bulb {
  x: number;
  y: number;
  /** Inclinação da lâmpada, em graus: perpendicular ao fio, pendurada para baixo. */
  angle: number;
  color: string;
  /** Em qual das três sequências ela pisca (o atraso da animação). */
  group: number;
}

/** Ponto e tangente da curva quadrática (p0, p1, p2) em t. */
function onCurve(p0: readonly number[], p1: readonly number[], p2: readonly number[], t: number) {
  const u = 1 - t;
  const x = u * u * p0[0]! + 2 * u * t * p1[0]! + t * t * p2[0]!;
  const y = u * u * p0[1]! + 2 * u * t * p1[1]! + t * t * p2[1]!;
  const dx = 2 * u * (p1[0]! - p0[0]!) + 2 * t * (p2[0]! - p1[0]!);
  const dy = 2 * u * (p1[1]! - p0[1]!) + 2 * t * (p2[1]! - p1[1]!);
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

const WIRE = SWAGS.map(
  ([p0, p1, p2], i) => `${i ? "" : `M${p0[0]} ${p0[1]} `}Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`,
).join(" ");

const BULBS: Bulb[] = SWAGS.flatMap(([p0, p1, p2], swag) =>
  Array.from({ length: BULBS_PER_SWAG }, (_, n) => {
    const index = swag * BULBS_PER_SWAG + n;
    const point = onCurve(p0, p1, p2, (n + 0.5) / BULBS_PER_SWAG);
    return { ...point, color: BULB_COLORS[index % BULB_COLORS.length]!, group: index % 3 };
  }),
);

/** Um fio de pisca-pisca no canto (`side`), pendurado na borda de baixo do cabeçalho. */
function Garland({ side }: { side: "left" | "right" }) {
  return (
    <svg
      aria-hidden
      data-testid="theme-garland"
      className="zm-garland"
      data-side={side}
      viewBox={`0 0 ${GARLAND_WIDTH} ${GARLAND_HEIGHT}`}
    >
      <path d={WIRE} className="zm-garland-wire" />
      {BULBS.map((bulb) => (
        <g
          key={`${bulb.x}:${bulb.y}`}
          transform={`translate(${bulb.x} ${bulb.y}) rotate(${bulb.angle})`}
          className="zm-bulb"
          data-group={bulb.group}
          style={{ color: bulb.color }}
        >
          <circle className="zm-bulb-glow" cy="9" r="10" />
          <rect className="zm-bulb-socket" x="-2.5" y="0" width="5" height="4" rx="1" />
          <ellipse className="zm-bulb-light" cy="9" rx="3.6" ry="5.6" />
        </g>
      ))}
    </svg>
  );
}

/** As bolinhas da árvore: posição (no viewBox 80×110) e cor. */
const ORNAMENTS = [
  [34, 40, 0],
  [48, 52, 1],
  [28, 62, 3],
  [52, 72, 0],
  [38, 80, 1],
  [22, 86, 2],
  [58, 90, 3],
] as const;

/** A mini-árvore: três camadas com neve nas pontas, estrela que cintila e bolinhas que brilham. */
function MiniTree() {
  return (
    <svg
      aria-hidden
      data-testid="theme-tree"
      data-snow-anchor
      className="zm-tree"
      viewBox="0 0 80 110"
    >
      <rect className="zm-tree-trunk" x="34" y="94" width="12" height="16" rx="2" />
      <path className="zm-tree-tier zm-tree-tier-3" d="M40 50 L72 96 Q40 102 8 96 Z" />
      <path
        className="zm-tree-snow"
        d="M8 96 Q14 92 20 96 Q30 92 40 97 Q50 92 60 96 Q66 92 72 96 Q40 102 8 96 Z"
      />
      <path className="zm-tree-tier zm-tree-tier-2" d="M40 30 L64 70 Q40 76 16 70 Z" />
      <path
        className="zm-tree-snow"
        d="M16 70 Q22 66 28 70 Q34 66 40 71 Q46 66 52 70 Q58 66 64 70 Q40 76 16 70 Z"
      />
      <path className="zm-tree-tier zm-tree-tier-1" d="M40 12 L56 44 Q40 49 24 44 Z" />
      <path
        className="zm-tree-snow"
        d="M24 44 Q30 40 34 44 Q40 40 46 44 Q50 40 56 44 Q40 49 24 44 Z"
      />
      {ORNAMENTS.map(([x, y, color], i) => (
        <circle
          key={`${x}:${y}`}
          className="zm-ornament"
          cx={x}
          cy={y}
          r="3"
          style={{ color: BULB_COLORS[color], animationDelay: `${-i * 0.45}s` }}
        />
      ))}
      <polygon
        className="zm-tree-star"
        points="40,0 42.9,7.1 50.5,7.5 44.6,12.3 46.5,19.6 40,15.5 33.5,19.6 35.4,12.3 29.5,7.5 37.1,7.1"
      />
    </svg>
  );
}

/**
 * Põe em --fx-header a altura do cabeçalho (ele cresce com o timer e o aviso de offline): os
 * pisca-piscas ficam pendurados na borda de baixo dele.
 */
function useHeaderHeight() {
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--fx-header", `${header.getBoundingClientRect().height}px`);
    });
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--fx-header");
    };
  }, []);
}

export function NoiteFeliz({ reducedMotion }: ThemeEffectProps) {
  useHeaderHeight();
  return (
    <>
      {!reducedMotion && <Snowfall />}
      <Garland side="left" />
      <Garland side="right" />
      <MiniTree />
    </>
  );
}
