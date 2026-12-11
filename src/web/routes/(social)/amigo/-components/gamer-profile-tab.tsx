import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import type { ProfileSort } from "@shared/profile";
import { FavoritesSection } from "@/features/gamer-profile/favorites-section";
import { PersonalitySection } from "@/features/gamer-profile/personality-section";
import { sortParams } from "@/features/gamer-profile/profile-sort";
import { ValuesCard } from "@/features/gamer-profile/values-card";
import { memberGamerProfileQuery } from "@/features/group/queries";
import { formatMinutes } from "@/lib/format";

const route = getRouteApi("/(social)/amigo/$handle");

export function GamerProfileTab({ handle, person }: { handle: string; person: string }) {
  const { por } = route.useSearch();
  const { data: profile } = useSuspenseQuery(memberGamerProfileQuery(handle));
  const asked: ProfileSort = sortParams[por ?? "horas"];
  // Sem as notas compartilhadas, não há como ordenar por nota.
  const sort = asked === "rating" && !profile.ratingsShared ? "minutes" : asked;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">
        {profile.gamesCounted === 0
          ? `O jeito de jogar de ${person} aparece aqui quando jogar ou zerar alguns jogos.`
          : `O jeito de jogar de ${person}, a partir dos ${profile.gamesCounted} ${profile.gamesCounted === 1 ? "jogo" : "jogos"} que jogou ou zerou (${formatMinutes(profile.totalMinutes)} no total).`}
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
