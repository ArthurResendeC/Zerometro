import type { ReactNode } from "react";

// Peças comuns dos gráficos feitos à mão (heatmap, linha do tempo, colunas, radar): o balão no
// estilo pixel do app e as marcas "redondas" dos eixos.

interface ChartTooltipBoxProps {
  /** O valor vem primeiro e em destaque; o rótulo (ex.: a semana) fica secundário. */
  value: ReactNode;
  label: ReactNode;
}

export function ChartTooltipBox({ value, label }: ChartTooltipBoxProps) {
  return (
    <div className="m-0.5 space-y-0.5 bg-card px-2 py-1.5 pixel-frame-thin">
      <p className="text-sm text-foreground tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/** Marcas "redondas" em horas para um eixo em minutos: 0, 2h, 4h… (até ~4 divisões). */
export function hourTicks(maxMinutes: number): number[] {
  const maxHours = Math.max(1, maxMinutes / 60);
  const step = [1, 2, 5, 10, 20, 50, 100].find((s) => maxHours / s <= 4) ?? 200;
  const count = Math.ceil(maxHours / step);
  return Array.from({ length: count + 1 }, (_, i) => i * step * 60);
}
