import { createLazyFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import type { LibraryItem } from "@shared/library";
import { formatScore } from "@shared/ratings";
import { ArrowLeftIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { RatingWizard } from "@/features/rating/rating-wizard";
import { completionsQuery } from "@/features/completions/queries";
import { libraryByIgdbQuery } from "@/features/library/queries";
import { ratingTemplateQuery, useCreateRating } from "@/features/rating/queries";

export const Route = createLazyFileRoute("/jogo/$igdbId/avaliar")({ component: RatePage });

function RatePage() {
  const { igdbId } = Route.useParams();
  const { rapida } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: item } = useSuspenseQuery(libraryByIgdbQuery(igdbId));

  if (!item) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">Só dá para avaliar jogos da biblioteca.</p>
        <Button asChild variant="outline">
          <Link to="/jogo/$igdbId" params={{ igdbId }}>
            Voltar para o jogo
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/jogo/$igdbId" params={{ igdbId }} search={{ aba: "meu-jogo" }}>
          <ArrowLeftIcon /> {item.name}
        </Link>
      </Button>
      <Wizard
        item={item}
        quick={rapida === true}
        onSaved={() =>
          void navigate({ to: "/jogo/$igdbId", params: { igdbId }, search: { aba: "meu-jogo" } })
        }
      />
    </div>
  );
}

function Wizard({
  item,
  quick,
  onSaved,
}: {
  item: LibraryItem;
  quick: boolean;
  onSaved: () => void;
}) {
  const { data: template } = useSuspenseQuery(ratingTemplateQuery(item.gameId));
  const completions = useQuery(completionsQuery(item.gameId)).data ?? [];
  const create = useCreateRating(item.gameId);

  return (
    <RatingWizard
      item={item}
      template={template}
      completions={completions}
      quickStart={quick}
      saving={create.isPending}
      onSave={async (input) => {
        const { rating } = await create.mutateAsync(input);
        toast.success(`${item.name}: nota ${formatScore(rating.final)}`, {
          description: rating.weighted === null ? "Nota de coração salva" : "Avaliação salva",
        });
        onSaved();
      }}
    />
  );
}
