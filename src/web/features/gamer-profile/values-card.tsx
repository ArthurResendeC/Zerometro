import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { criteriaHighlights, MIN_CRITERION_GAMES } from "@shared/profile";
import type { CriterionAverage } from "@shared/ratings";
import { SCORE_MAX } from "@shared/rating-criteria";
import { Card } from "@/components/ui/card";
import { currentLocale } from "@/lib/i18n";
import { tNs } from "@/lib/i18n";

const score = (value: number) =>
  value.toLocaleString(currentLocale() === "en" ? "en-US" : "pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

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
  const { t } = useTranslation("library");
  const { top, weakest } = criteriaHighlights(criteria);
  if (top.length === 0) return null;

  return (
    <Card className="gap-3">
      <div>
        <h2 className="display-xs text-muted-foreground">
          {person ? t("pf.values.titlePerson", { person }) : t("pf.values.titleYou")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("pf.values.help", {
            who: person ? t("pf.values.whoPerson", { person }) : t("pf.values.whoYou"),
            max: SCORE_MAX,
            min: MIN_CRITERION_GAMES,
          })}{" "}
          <Link to="/how-we-rate" className="text-info underline">
            {t("pf.values.howWe")}
          </Link>
        </p>
      </div>
      <ol className="flex flex-wrap gap-2">
        {top.map((c, index) => (
          <li key={c.criterion} className="flex items-baseline gap-2 bg-accent px-3 py-2">
            <span className="display-xs text-muted-foreground">
              {t("pf.values.rank", { n: index + 1 })}
            </span>
            <span>{tNs("info", `criteria.${c.criterion}.label`)}</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {score(c.average)} · {t("pf.values.games", { count: c.count, n: c.count })}
            </span>
          </li>
        ))}
      </ol>
      {weakest && (
        <p className="text-sm text-muted-foreground">
          {t("pf.values.weakest")}{" "}
          <span className="text-foreground">
            {tNs("info", `criteria.${weakest.criterion}.label`)}
          </span>{" "}
          {t("pf.values.weakDetail", {
            avg: score(weakest.average),
            count: t("pf.values.games", { count: weakest.count, n: weakest.count }),
          })}
        </p>
      )}
    </Card>
  );
}
