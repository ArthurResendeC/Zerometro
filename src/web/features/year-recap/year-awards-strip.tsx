import { StarIcon } from "@/components/icons";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { YearAward } from "@shared/year-recap";
import { GameCover } from "@/components/game-cover";

/** Os jogos do ano (um por retrospectiva), do mais recente ao mais antigo. Vazio, não aparece. */
export function YearAwardsStrip({ awards }: { awards: readonly YearAward[] }) {
  const { t } = useTranslation("yearRecap");
  if (awards.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="display-sm">{t("awards.title")}</h2>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {awards.map((award) => (
          <li key={award.year}>
            <Link
              to="/game/$igdbId"
              params={{ igdbId: award.igdbId }}
              className="block space-y-1"
              title={award.name}
            >
              <GameCover name={award.name} imageId={award.coverImageId} />
              <p className="flex items-center gap-1.5 font-pixel text-[12px]">
                <StarIcon aria-hidden className="size-3" />
                {award.year}
              </p>
              <p className="truncate text-sm">{award.name}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
