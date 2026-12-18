import { type ReactNode, useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { addDays, diffInDays, startOfWeek } from "@shared/dates";
import type { Heatmap } from "@shared/stats";
import { Card } from "@/components/ui/card";
import { ChartTooltipBox } from "@/components/ui/chart";
import { currentLocale } from "@/lib/i18n";
import { formatMinutes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { type HeatLevel, heatColors, heatLevel, heatThresholds } from "./heat-levels";
import { useMarkTooltip } from "./use-mark-tooltip";

// Heatmap estilo GitHub: uma coluna por semana (segunda a domingo), uma célula por dia.
// No celular a grade rola de lado e começa mostrando as semanas mais recentes.
// Com mouse o dia aparece no hover; no toque, tocar num dia fixa o balão (useMarkTooltip).

const WEEKDAY_ROWS = [
  ["mon", "st.wd.mon"],
  ["tue", ""],
  ["wed", "st.wd.wed"],
  ["thu", ""],
  ["fri", "st.wd.fri"],
  ["sat", ""],
  ["sun", "st.wd.sun"],
] as const;

/** Formatadores no idioma do site (criados a cada uso: são poucos e o idioma pode mudar). */
const intlLocale = () => (currentLocale() === "en" ? "en-US" : "pt-BR");
const monthText = (date: string) =>
  new Intl.DateTimeFormat(intlLocale(), { month: "short", timeZone: "UTC" })
    .format(utc(date))
    .replace(".", "");
/** "dom., 14 de dez. de 2026": a data de um dia do heatmap (no balão e no modal do dia). */
export const dayText = (date: string) =>
  new Intl.DateTimeFormat(intlLocale(), {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(utc(date));

const utc = (date: string) => new Date(`${date}T00:00:00Z`);

interface HeatCell {
  date: string;
  minutes: number;
  level: HeatLevel;
  /** Dentro do período e não no futuro. */
  visible: boolean;
}

function buildWeeks(heatmap: Heatmap): HeatCell[][] {
  const byDate = new Map(heatmap.days.map((d) => [d.date, d.minutes]));
  const start = startOfWeek(heatmap.from);
  const count = Math.ceil((diffInDays(start, heatmap.to) + 1) / 7);
  return Array.from({ length: count }, (_w, week) =>
    Array.from({ length: 7 }, (_d, weekday) => {
      const date = addDays(start, week * 7 + weekday);
      const minutes = byDate.get(date) ?? 0;
      return {
        date,
        minutes,
        level: heatLevel(minutes, heatmap.streakMinMinutes),
        visible: date >= heatmap.from && date <= heatmap.to && date <= heatmap.today,
      };
    }),
  );
}

/** Nome do mês na coluna da semana em que ele começa (e no começo, se couber). */
function monthLabels(
  weeks: HeatCell[][],
  from: string,
  to: string,
): { column: number; label: string }[] {
  const labels: { column: number; label: string }[] = [];
  weeks.forEach((week, column) => {
    const first = week.find(
      (cell) => cell.date >= from && cell.date <= to && cell.date.endsWith("-01"),
    );
    if (first) labels.push({ column, label: monthText(first.date) });
  });
  // Período que não começa no dia 1: rotula a primeira coluna se o próximo mês estiver longe.
  if (!from.endsWith("-01") && (labels[0]?.column ?? Infinity) >= 3) {
    labels.unshift({ column: 0, label: monthText(from) });
  }
  return labels;
}

interface ActivityHeatmapProps {
  heatmap: Heatmap;
  /** Controles no cabeçalho (ex.: seletor de ano). */
  actions?: ReactNode;
  /** Recarregando outro período: mantém o desenho anterior, apagado. */
  stale?: boolean;
  /** Clicar num dia jogado (ex.: abrir os jogos do dia). Sem isso, o dia só tem o balão. */
  onDayClick?: (date: string) => void;
}

export function ActivityHeatmap({
  heatmap,
  actions,
  stale = false,
  onDayClick,
}: ActivityHeatmapProps) {
  const { t } = useTranslation("library");
  const weeks = buildWeeks(heatmap);
  const months = monthLabels(weeks, heatmap.from, heatmap.to);
  const tooltip = useMarkTooltip<HeatCell>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const period = heatmap.year ? t("st.periodYear", { year: heatmap.year }) : t("st.periodRolling");

  // Quando a grade não cabe, começa mostrando hoje na borda direita (ou o fim de um ano que
  // já passou). Para outro período, quem usa troca a `key` e o componente remonta.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const today = el.querySelector<HTMLElement>("[data-today]");
    el.scrollLeft = today
      ? today.offsetLeft + today.offsetWidth + 8 - el.clientWidth
      : el.scrollWidth;
  }, []);

  return (
    <Card className={cn("gap-3", stale && "opacity-60")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="display-xs text-muted-foreground">{t("st.heat.title")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {heatmap.playedDays > 0
              ? t("st.heat.summary", {
                  count: heatmap.playedDays,
                  n: heatmap.playedDays,
                  time: formatMinutes(heatmap.totalMinutes),
                  period,
                })
              : t("st.heat.none", { period })}
          </p>
        </div>
        {actions}
      </div>

      {/* select-none e sem callout: segurar o dedo no celular selecionava a grade como texto. */}
      <div className="flex gap-2 [--cell:12px] select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] lg:[--cell:17px]">
        <div
          aria-hidden
          className="grid shrink-0 grid-rows-[1.25rem_repeat(7,var(--cell))] gap-0.5 text-xs leading-none text-muted-foreground"
        >
          <span />
          {WEEKDAY_ROWS.map(([key, labelKey]) => (
            <span key={key} className="flex items-center">
              {labelKey ? t(labelKey) : ""}
            </span>
          ))}
        </div>

        <div ref={scrollRef} className="relative min-w-0 overflow-x-auto pb-2">
          {/* Só visual: leitores de tela recebem o resumo acima e a tabela abaixo. */}
          <div
            aria-hidden
            className="grid w-max gap-0.5"
            style={{
              gridTemplateColumns: `repeat(${weeks.length}, var(--cell))`,
              gridTemplateRows: "1.25rem repeat(7, var(--cell))",
            }}
            onPointerLeave={tooltip.onPointerLeave}
          >
            {months.map(({ column, label }) => (
              <span
                key={`${column}-${label}`}
                aria-hidden
                data-slot="heatmap-month"
                className="text-xs leading-none whitespace-nowrap text-muted-foreground"
                style={{ gridRow: 1, gridColumn: `${column + 1} / span 3` }}
              >
                {label}
              </span>
            ))}
            {weeks.flatMap((week, column) =>
              week.map((cell, weekday) => {
                const clickable = Boolean(onDayClick) && cell.visible && cell.minutes > 0;
                return (
                  <span
                    key={cell.date}
                    data-date={cell.date}
                    {...(cell.visible &&
                      tooltip.mark(
                        cell.date,
                        cell,
                        clickable ? () => onDayClick?.(cell.date) : undefined,
                      ))}
                    data-today={cell.date === heatmap.today || undefined}
                    style={{
                      gridRow: weekday + 2,
                      gridColumn: column + 1,
                      background: cell.visible ? heatColors[cell.level] : undefined,
                    }}
                    className={cn(
                      "size-(--cell)",
                      cell.visible && "hover:brightness-125",
                      clickable && "cursor-pointer",
                      cell.date === heatmap.today && "frame-inset",
                      tooltip.isPinned(cell.date) &&
                        "brightness-125 outline-2 outline-offset-1 outline-foreground",
                    )}
                  />
                );
              }),
            )}
          </div>
        </div>
      </div>

      <HeatLegend streakMinMinutes={heatmap.streakMinMinutes} />

      {tooltip.tooltip((cell) => (
        <ChartTooltipBox
          value={cell.minutes > 0 ? formatMinutes(cell.minutes) : t("st.heat.notPlayed")}
          label={dayText(cell.date)}
        />
      ))}

      {/* sr-only numa div: em <table> a altura de 1px e o overflow não valem. */}
      <div className="sr-only">
        <table>
          <caption>{t("st.heat.tableCaption", { period })}</caption>
          <tbody>
            {heatmap.days.map((day) => (
              <tr key={day.date}>
                <th scope="row">{dayText(day.date)}</th>
                <td>{formatMinutes(day.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** Legenda com o significado de cada degrau (o primeiro corte é o mínimo da ofensiva). */
function HeatLegend({ streakMinMinutes }: { streakMinMinutes: number }) {
  const { t } = useTranslation("library");
  const [counts, more, most] = heatThresholds(streakMinMinutes);
  const items: [HeatLevel, string][] = [
    [0, t("st.heat.notPlayed")],
    [1, t("st.heat.lessThan", { time: formatMinutes(counts) })],
    [2, t("st.heat.range", { from: formatMinutes(counts), to: formatMinutes(more) })],
    [3, t("st.heat.range", { from: formatMinutes(more), to: formatMinutes(most) })],
    [4, t("st.heat.orMore", { time: formatMinutes(most) })],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map(([level, label]) => (
        <li key={level} className="flex items-center gap-1.5">
          <span aria-hidden className="size-3" style={{ background: heatColors[level] }} />
          {label}
        </li>
      ))}
    </ul>
  );
}
