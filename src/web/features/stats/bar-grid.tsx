import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMarkTooltip } from "./use-mark-tooltip";

// Barras feitas à mão em HTML/CSS (como o heatmap e a linha do tempo). Cores sempre por token
// (var(--chart-*), var(--primary)), para claro e escuro saírem do mesmo código; o balão é o
// `useMarkTooltip`.

interface BarGridBar {
  value: number;
  /** Qualquer cor CSS, de preferência um token. */
  color: string;
}

interface BarGridGroup<T> {
  key: string;
  /** Rótulo curto do eixo X. */
  label: string;
  bars: BarGridBar[];
  /** O que o balão recebe ao passar o mouse ou tocar. */
  item: T;
}

interface BarGridProps<T> {
  groups: BarGridGroup<T>[];
  /** Marcas do eixo Y, em ordem crescente; a última é o topo do gráfico. */
  ticks: number[];
  formatTick: (value: number) => string;
  /** Largura máxima de cada barra, em px. */
  maxBarWidth: number;
  /** Altura da área do gráfico, eixo X incluso (ex.: "h-40"). */
  className?: string;
  renderTooltip: (item: T) => ReactNode;
}

/** Quantos rótulos do eixo X cabem: mostra de N em N quando há muitas colunas. */
const MAX_X_LABELS = 13;

/** Barras verticais (uma ou várias por coluna) sobre grade horizontal, com balão por coluna. */
export function BarGrid<T>({
  groups,
  ticks,
  formatTick,
  maxBarWidth,
  className,
  renderTooltip,
}: BarGridProps<T>) {
  const marks = useMarkTooltip<T>();
  const top = ticks.at(-1) || 1;
  const pct = (value: number) => `${(value / top) * 100}%`;
  const step = Math.ceil(groups.length / MAX_X_LABELS);

  return (
    <div data-slot="chart" className={cn("flex w-full text-xs tabular-nums", className)}>
      {/* Eixo Y: o rótulo de cada marca fica na altura da sua linha. */}
      <div aria-hidden className="relative mb-5 w-9 shrink-0 text-muted-foreground">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-2 translate-y-1/2 leading-none"
            style={{ bottom: pct(tick) }}
          >
            {formatTick(tick)}
          </span>
        ))}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div
          className="relative flex-1 border-b-(length:--rule) border-border"
          onPointerLeave={marks.onPointerLeave}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              aria-hidden
              className="absolute inset-x-0 h-px bg-muted"
              style={{ bottom: pct(tick) }}
            />
          ))}
          <div className="absolute inset-0 flex">
            {groups.map((group) => (
              <div
                key={group.key}
                {...marks.mark(group.key, group.item)}
                className={cn(
                  "flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 px-1 hover:bg-muted/60",
                  marks.isPinned(group.key) && "bg-muted/60",
                )}
              >
                {group.bars.map((bar, i) => (
                  <div
                    // oxlint-disable-next-line react/no-array-index-key
                    key={i}
                    className="min-w-0 flex-1"
                    style={{ height: pct(bar.value), maxWidth: maxBarWidth, background: bar.color }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Eixo X. */}
        <div aria-hidden className="flex h-5 items-end text-muted-foreground">
          {groups.map((group, i) => (
            <span key={group.key} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
              {i % step === 0 ? group.label : ""}
            </span>
          ))}
        </div>
      </div>

      {marks.tooltip(renderTooltip)}
    </div>
  );
}
