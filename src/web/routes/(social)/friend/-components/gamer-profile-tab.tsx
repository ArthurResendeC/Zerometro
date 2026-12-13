import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { ProfileSort } from "@shared/profile";
import { FavoritesSection } from "@/features/gamer-profile/favorites-section";
import { PersonalitySection } from "@/features/gamer-profile/personality-section";
import { sortParams } from "@/features/gamer-profile/profile-sort";
import { ValuesCard } from "@/features/gamer-profile/values-card";
import { memberGamerProfileQuery } from "@/features/group/queries";
import { formatMinutes } from "@/lib/format";

const route = getRouteApi("/(social)/friend/$handle");

export function GamerProfileTab({ handle, person }: { handle: string; person: string }) {
  const { t } = useTranslation("library");
  const { by } = route.useSearch();
  const { data: profile } = useSuspenseQuery(memberGamerProfileQuery(handle));
  const asked: ProfileSort = sortParams[by ?? "hours"];
  // Sem as notas compartilhadas, não há como ordenar por nota.
  const sort = asked === "rating" && !profile.ratingsShared ? "minutes" : asked;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">
        {profile.gamesCounted === 0
          ? t("fr.g.empty", { person })
          : t("fr.g.sub", {
              count: profile.gamesCounted,
              n: profile.gamesCounted,
              person,
              time: formatMinutes(profile.totalMinutes),
            })}
      </p>

      {profile.personality && (
        <PersonalitySection personality={profile.personality} person={person} />
      )}

      {profile.criteria && profile.criteria.length > 0 && (
        <ValuesCard criteria={profile.criteria} person={person} />
      )}

      <FavoritesSection
        rows={profile}
        sort={sort}
        withRating={profile.ratingsShared}
        person={person}
      />
    </div>
  );
}
