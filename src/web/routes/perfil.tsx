import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { FavoritesSection } from "@/features/gamer-profile/favorites-section";
import { PersonalitySection } from "@/features/gamer-profile/personality-section";
import { sortParamFor, sortParams } from "@/features/gamer-profile/profile-sort";
import { useGamerProfile } from "@/features/gamer-profile/use-gamer-profile";
import { ValuesCard } from "@/features/gamer-profile/values-card";
import { formatMinutes } from "@/lib/format";
import { profileQuery } from "@/lib/queries";

const searchSchema = z.object({
  por: z.enum(["horas", "zerados", "nota"]).optional().catch(undefined),
});

export const Route = createFileRoute("/perfil")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()),
  component: ProfilePage,
});

function ProfilePage() {
  const { por } = Route.useSearch();
  const navigate = Route.useNavigate();
  const profile = useGamerProfile();

  return (
    // gap, não space-y: a margem da moldura do Card anularia a do space-y.
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-lg">Perfil de gamer</h1>
        <p className="mt-2 text-muted-foreground">
          {profile.gamesCounted === 0
            ? "Seu jeito de jogar aparece aqui quando você jogar ou zerar alguns jogos."
            : `Seu jeito de jogar, a partir dos ${profile.gamesCounted} ${profile.gamesCounted === 1 ? "jogo" : "jogos"} que você jogou ou zerou (${formatMinutes(profile.totalMinutes)} no total).`}
        </p>
      </div>

      <PersonalitySection personality={profile.personality} />

      {profile.criteria.length > 0 && <ValuesCard criteria={profile.criteria} />}

      <FavoritesSection
        rows={profile}
        sort={sortParams[por ?? "horas"]}
        onSortChange={(sort) => navigate({ search: { por: sortParamFor(sort) }, replace: true })}
      />
    </div>
  );
}
