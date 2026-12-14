import { createLazyFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { LibraryItem } from "@shared/library";
import { formatScore } from "@shared/ratings";
import { ArrowLeftIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { RatingWizard } from "@/features/rating/rating-wizard";
import { completionsQuery } from "@/features/completions/queries";
import { libraryByIgdbQuery } from "@/features/library/queries";
import { ratingTemplateQuery, useCreateRating } from "@/features/rating/queries";
import { currentLocale } from "@/lib/i18n";

export const Route = createLazyFileRoute("/game/$igdbId/rate")({ component: RatePage });

function RatePage() {
  const { t } = useTranslation("library");
  const { igdbId } = Route.useParams();
  const { quick } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: item } = useSuspenseQuery(libraryByIgdbQuery(igdbId));

  if (!item) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">{t("rt.noItem")}</p>
        <Button asChild variant="outline">
          <Link to="/game/$igdbId" params={{ igdbId }}>
            {t("rt.backGame")}
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/game/$igdbId" params={{ igdbId }} search={{ tab: "my-game" }}>
          <ArrowLeftIcon /> {item.name}
        </Link>
      </Button>
      <Wizard
        item={item}
        quick={quick === true}
        onSaved={() =>
          void navigate({ to: "/game/$igdbId", params: { igdbId }, search: { tab: "my-game" } })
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
  const { t } = useTranslation("library");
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
        toast.success(
          t("rt.saved", { name: item.name, score: formatScore(rating.final, currentLocale()) }),
          {
            description: rating.weighted === null ? t("rt.heartSaved") : t("rt.ratingSaved"),
          },
        );
        onSaved();
      }}
    />
  );
}
