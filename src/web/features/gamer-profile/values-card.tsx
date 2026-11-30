import { Link } from "@tanstack/react-router";
import { criteriaHighlights, MIN_CRITERION_GAMES } from "@shared/profile";
import type { CriterionAverage } from "@shared/ratings";
import { criteriaById, SCORE_MAX } from "@shared/rating-criteria";
import { Card } from "@/components/ui/card";

const score = (value: number) =>
  value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * "Onde seus jogos se destacam": os critérios de maior média e o de menor, sem gráfico. Some se
 * nenhum critério tiver jogos o bastante.
 */
export function ValuesCard({
  criteria,
  person,
}: {
  criteria: CriterionAverage[];
  person?: string;
}) {
  const { top, weakest } = criteriaHighlights(criteria);
  if (top.length === 0) return null;

  return (
    <Card className="gap-3">
      <div>
        <h2 className="display-xs text-muted-foreground">
          Onde {person ? `os jogos de ${person}` : "seus jogos"} se destacam
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          A média de cada critério nas {person ? `avaliações de ${person}` : "suas avaliações"}, de
          1 a {SCORE_MAX}. Só entram os avaliados em {MIN_CRITERION_GAMES} jogos ou mais.{" "}
          <Link to="/como-avaliamos" className="text-info underline">
            Como avaliamos
          </Link>
        </p>
      </div>
      <ol className="flex flex-wrap gap-2">
        {top.map((c, index) => (
          <li key={c.criterion} className="flex items-baseline gap-2 bg-accent px-3 py-2">
            <span className="display-xs text-muted-foreground">{index + 1}º</span>
            <span>{criteriaById[c.criterion].label}</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {score(c.average)} · {c.count} jogos
            </span>
          </li>
        ))}
      </ol>
      {weakest && (
        <p className="text-sm text-muted-foreground">
          Ponto fraco mais comum:{" "}
          <span className="text-foreground">{criteriaById[weakest.criterion].label}</span> (
          {score(weakest.average)} · {weakest.count} jogos).
        </p>
      )}
    </Card>
  );
}
