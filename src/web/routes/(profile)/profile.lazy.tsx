import { createLazyFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { FavoritesSection } from "@/features/gamer-profile/favorites-section";
import { PersonalitySection } from "@/features/gamer-profile/personality-section";
import { sortParams } from "@/features/gamer-profile/profile-sort";
import { useGamerProfile } from "@/features/gamer-profile/use-gamer-profile";
import { ValuesCard } from "@/features/gamer-profile/values-card";
import { formatMinutes } from "@/lib/format";
import { useQuery } from "@tanstack/react-query";
import { yearAwardsQuery } from "@/features/year-recap/queries";
import { YearAwardsStrip } from "@/features/year-recap/year-awards-strip";

export const Route = createLazyFileRoute("/(profile)/profile")({ component: ProfilePage });

function ProfilePage() {
  const { t } = useTranslation("library");
  const { by } = Route.useSearch();
  const profile = useGamerProfile();
  const { data: awards = [] } = useQuery(yearAwardsQuery());

  return (
    // gap, não space-y: a margem da moldura do Card anularia a do space-y.
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-lg">{t("pf.title")}</h1>
        <p className="mt-2 text-muted-foreground">
          {profile.gamesCounted === 0
            ? t("pf.empty")
            : t("pf.sub", {
                count: profile.gamesCounted,
                n: profile.gamesCounted,
                time: formatMinutes(profile.totalMinutes),
              })}
        </p>
      </div>

      <PersonalitySection personality={profile.personality} />

      <YearAwardsStrip awards={awards} />

      {profile.criteria.length > 0 && <ValuesCard criteria={profile.criteria} />}

      <FavoritesSection rows={profile} sort={sortParams[by ?? "hours"]} />
    </div>
  );
}
