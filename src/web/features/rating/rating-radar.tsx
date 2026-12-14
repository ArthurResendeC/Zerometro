import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { ratingCriteria, SCORE_MAX } from "@shared/rating-criteria";
import type { RatingScores } from "@shared/ratings";
import { ChartTooltipBox } from "@/components/ui/chart";
import { useMarkTooltip } from "@/features/stats/use-mark-tooltip";
import { cn } from "@/lib/utils";

// Radar das notas por critério (uma série só: sem legenda; o título da seção diz o que é).
// Feito à mão em SVG (viewBox fixo; a largura do SVG escala tudo junto). Só os critérios avaliados entram; com menos de 3, não há polígono e o radar não aparece.

interface RadarRow {
  label: string;
  question: string;
  score: number;
}

function radarRows(scores: RatingScores, t: TFunction<"info">): RadarRow[] {
  return ratingCriteria.flatMap((c) => {
    const score = scores[c.id];
    return typeof score === "number"
      ? [{ label: t(`criteria.${c.id}.label`), question: t(`criteria.${c.id}.question`), score }]
      : [];
  });
}

/** Lado do viewBox, centro e raio do polígono mais externo (a nota máxima). */
const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 88;

/** Ponto na direção do critério `index` (o primeiro no topo, em sentido horário), a `radius` do centro. */
function polar(index: number, count: number, radius: number) {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
  return { x: CENTER + radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
}

function points(coords: { x: number; y: number }[]) {
  return coords.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

export function RatingRadar({
  scores,
  caption,
  className,
}: {
  scores: RatingScores;
  caption: string;
  className?: string;
}) {
  const { t } = useTranslation("info");
  const rows = radarRows(scores, t);
  const tooltip = useMarkTooltip<RadarRow>();
  if (rows.length < 3) return null;

  const count = rows.length;
  const dots = rows.map((row, i) => polar(i, count, (row.score / SCORE_MAX) * RADIUS));

  return (
    <>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden
        className={cn("mx-auto aspect-square w-full max-w-80 overflow-visible text-xs", className)}
        onPointerLeave={tooltip.onPointerLeave}
      >
        {/* Grade: um polígono por nota e um raio por critério. */}
        <g fill="none" stroke="var(--muted)">
          {Array.from({ length: SCORE_MAX }, (_, i) => (
            <polygon
              key={i + 1}
              points={points(
                rows.map((_row, j) => polar(j, count, ((i + 1) / SCORE_MAX) * RADIUS)),
              )}
            />
          ))}
          {rows.map((row, i) => {
            const end = polar(i, count, RADIUS);
            return <line key={row.label} x1={CENTER} y1={CENTER} x2={end.x} y2={end.y} />;
          })}
        </g>

        <polygon
          points={points(dots)}
          fill="var(--chart-1)"
          fillOpacity={0.25}
          stroke="var(--chart-1)"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {rows.map((row, i) => {
          const label = polar(i, count, RADIUS + 12);
          const dx = label.x - CENTER;
          const dot = dots[i]!;
          return (
            <g key={row.label}>
              <text
                x={label.x}
                y={label.y}
                textAnchor={Math.abs(dx) < 1 ? "middle" : dx > 0 ? "start" : "end"}
                dominantBaseline="middle"
                fontSize={11}
                className="fill-muted-foreground"
              >
                {row.label}
              </text>
              {/* O alvo do toque é maior que o ponto. */}
              <circle
                cx={dot.x}
                cy={dot.y}
                r={12}
                fill="transparent"
                {...tooltip.mark(row.label, row)}
              />
              <circle
                cx={dot.x}
                cy={dot.y}
                r={tooltip.isPinned(row.label) ? 6 : 4}
                fill="var(--chart-1)"
                stroke="var(--card)"
                strokeWidth={2}
                pointerEvents="none"
              />
            </g>
          );
        })}
      </svg>
      {tooltip.tooltip((row) => (
        <ChartTooltipBox value={`${row.score} de ${SCORE_MAX}`} label={row.label} />
      ))}
      <div className="sr-only">
        <table>
          <caption>{caption}</caption>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>
                  {row.score} de {SCORE_MAX}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
