import { Link } from "@tanstack/react-router";
import type { CriterionAverage } from "@shared/ratings";
import { criteriaById, SCORE_MAX } from "@shared/rating-criteria";
import { Card } from "@/components/ui/card";

/** Critérios mostrados como "o que mais valoriza". */
const TOP = 3;

const score = (value: number) =>
  value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "O que você mais valoriza": os critérios de maior média e o de menor, sem gráfico. */
export function ValuesCard({
  criteria,
  person,
}: {
  criteria: CriterionAverage[];
  person?: string;
}) {
  const top = criteria.slice(0, TOP);
  // O de menor média só aparece se não estiver entre os de cima.
  const least = criteria.length > TOP ? criteria.at(-1) : undefined;

  return (
    <Card className="gap-3">
      <div>
        <h2 className="display-xs text-muted-foreground">O que {person ?? "você"} mais valoriza</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          A média de cada critério nas {person ? `avaliações de ${person}` : "suas avaliações"}, de
          1 a {SCORE_MAX}.{" "}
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
            <span className="text-sm text-muted-foreground tabular-nums">{score(c.average)}</span>
          </li>
        ))}
      </ol>
      {least && (
        <p className="text-sm text-muted-foreground">
          Liga menos para{" "}
          <span className="text-foreground">{criteriaById[least.criterion].label}</span> (
          {score(least.average)}).
        </p>
      )}
    </Card>
  );
}
