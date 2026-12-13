import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { ChartTooltipBox, hourTicks } from "@/components/ui/chart";
import { BarGrid } from "./bar-grid";
import { formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";

// Gráfico de colunas de uma série só (feito à mão, em HTML/CSS): barras finas, eixo em horas ou em
// quantidade, tooltip por coluna e uma tabela para leitores de tela.

interface Column {
  key: string;
  /** Rótulo curto do eixo X. */
  label: string;
  value: number;
  /** Rótulo completo, no tooltip e na tabela (ex.: "Semana de 16/11"). */
  title: string;
  /** Destaque (ex.: a semana atual), em laranja. */
  highlight?: boolean;
}

type ColumnUnit = "minutes" | "sessions" | "games";

interface ColumnChartProps {
  data: Column[];
  unit?: ColumnUnit;
  /** Descrição da tabela para leitores de tela. */
  caption: string;
  className?: string;
}

function formatColumnValue(value: number, unit: ColumnUnit, t: TFunction<"library">): string {
  if (unit === "minutes") return formatMinutes(value);
  if (unit === "games") return t("st.col.games", { count: value, n: value });
  return t("st.col.sessions", { count: value, n: value });
}

/** Marcas inteiras para contagens: 0, 1, 2… ou 0, 5, 10… (até ~4 divisões). */
function countTicks(max: number): number[] {
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => max / s <= 4) ?? 1000;
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step);
}

export function ColumnChart({ data, unit = "minutes", caption, className }: ColumnChartProps) {
  const { t } = useTranslation("library");
  const max = Math.max(...data.map((d) => d.value), 0);
  const ticks = unit === "minutes" ? hourTicks(max) : countTicks(max);

  return (
    <>
      <BarGrid
        className={cn("h-40", className)}
        groups={data.map((d) => ({
          key: d.key,
          label: d.label,
          item: d,
          bars: [{ value: d.value, color: d.highlight ? "var(--primary)" : "var(--chart-2)" }],
        }))}
        ticks={ticks}
        formatTick={(value) => (unit === "minutes" ? `${value / 60}h` : `${value}`)}
        maxBarWidth={24}
        renderTooltip={(d) => (
          <ChartTooltipBox value={formatColumnValue(d.value, unit, t)} label={d.title} />
        )}
      />
      {/* Os valores não dependem do hover. */}
      {/* sr-only numa div: em <table> a altura de 1px e o overflow não valem. */}
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.key}>
                <th scope="row">{d.title}</th>
                <td>{formatColumnValue(d.value, unit, t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
