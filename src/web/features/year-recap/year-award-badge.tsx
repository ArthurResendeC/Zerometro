import { StarIcon } from "@/components/icons";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { yearAwardsQuery } from "./queries";

/** "Seu jogo do ano de 2026" na página do jogo, se ele foi eleito em alguma retrospectiva. */
export function YearAwardBadge({ igdbId }: { igdbId: number }) {
  const { t } = useTranslation("yearRecap");
  const { data: awards } = useQuery(yearAwardsQuery());
  const years = (awards ?? []).filter((a) => a.igdbId === igdbId).map((a) => a.year);
  if (years.length === 0) return null;
  return (
    <Badge>
      <StarIcon aria-hidden />
      {t("awards.badge", { years: years.toSorted((a, b) => a - b).join(", ") })}
    </Badge>
  );
}
