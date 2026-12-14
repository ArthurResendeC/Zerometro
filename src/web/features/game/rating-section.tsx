import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { DEFAULT_TIME_ZONE, todayIn } from "@shared/dates";
import type { LibraryItem } from "@shared/library";
import type { CriterionId } from "@shared/rating-criteria";
import { formatScore, type RatingItem, ratingModeLabel } from "@shared/ratings";
import { StarIcon, TrashIcon } from "@/components/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RatingRadar } from "@/features/rating/rating-radar";
import { useRatingDrafts } from "@/features/rating/rating-draft-store";
import { formatCompletion, formatDate } from "@/lib/format";
import { completionsQuery } from "@/features/completions/queries";
import { gameRatingsQuery, useDeleteRating } from "@/features/rating/queries";
import { currentLocale, tNs } from "@/lib/i18n";

// Seção "Avaliação" da página do jogo: a avaliação atual (radar, as três notas, review) e o
// botão para avaliar.

/** Dia (no fuso do usuário) de um instante ISO. */
const dateOf = (iso: string) => formatDate(todayIn(DEFAULT_TIME_ZONE, new Date(iso)));

export function RatingSection({ item }: { item: LibraryItem }) {
  const { t } = useTranslation("game");
  const ratings = useQuery(gameRatingsQuery(item.gameId));
  const completions = useQuery(completionsQuery(item.gameId)).data ?? [];
  const hasDraft = useRatingDrafts((s) => s.drafts[item.gameId] !== undefined);
  const [latest] = ratings.data ?? [];
  const completionLabel = (id: number | null) => {
    const found = id === null ? undefined : completions.find((c) => c.id === id);
    return found ? formatCompletion(t(`done.${found.type}`), found.completedOn) : null;
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="display-md">{t("review.title")}</h2>
        <div className="flex flex-wrap justify-end">
          <Button asChild size="sm" variant={latest ? "outline" : "default"}>
            <Link to="/game/$igdbId/rate" params={{ igdbId: item.igdbId }}>
              <StarIcon />{" "}
              {hasDraft ? t("review.continue") : latest ? t("review.reevaluate") : t("review.rate")}
            </Link>
          </Button>
          {!latest && !hasDraft && (
            <Button asChild size="sm" variant="ghost">
              <Link
                to="/game/$igdbId/rate"
                params={{ igdbId: item.igdbId }}
                search={{ quick: true }}
              >
                {t("review.quick")}
              </Link>
            </Button>
          )}
        </div>
      </div>

      {ratings.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : !latest ? (
        <p className="text-sm text-muted-foreground">
          {t("review.empty")}{" "}
          <Link to="/how-we-rate" className="text-info underline">
            {t("review.howWeRate")}
          </Link>
        </p>
      ) : (
        <CurrentRating rating={latest} playthrough={completionLabel(latest.completionId)} />
      )}
    </section>
  );
}

function CurrentRating({
  rating,
  playthrough,
}: {
  rating: RatingItem;
  playthrough: string | null;
}) {
  const { t } = useTranslation("game");
  const notes = Object.entries(rating.criterionNotes ?? {}) as [CriterionId, string][];
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">{t("review.final")}</p>
          <p className="display-xl tabular-nums">{formatScore(rating.final, currentLocale())}</p>
        </div>
        <dl className="flex gap-4 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">{t("review.weighted")}</dt>
            <dd className="tabular-nums">
              {rating.weighted === null ? "—" : formatScore(rating.weighted, currentLocale())}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("review.heart")}</dt>
            <dd className="tabular-nums">{formatScore(rating.enjoyment, currentLocale())}</dd>
          </div>
        </dl>
      </div>
      <p className="text-xs text-muted-foreground">
        {dateOf(rating.createdAt)} · {ratingModeLabel(rating.mode, currentLocale())}
        {rating.applicableCount > 0 && ` · ${tNs("info", `preset.${rating.preset}.label`)}`}
        {playthrough && ` · ${playthrough}`}
      </p>

      <RatingRadar scores={rating.scores} caption={t("review.radarCaption")} />

      {rating.review && <p className="whitespace-pre-line">{rating.review}</p>}
      {notes.length > 0 && (
        <dl className="space-y-1 text-sm">
          {notes.map(([id, text]) => (
            <div key={id}>
              <dt className="inline text-muted-foreground">
                {tNs("info", `criteria.${id}.label`)}:{" "}
              </dt>
              <dd className="inline">{text}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex justify-end">
        <DeleteRatingButton rating={rating} />
      </div>
    </Card>
  );
}

function DeleteRatingButton({ rating }: { rating: RatingItem }) {
  const { t } = useTranslation("game");
  const remove = useDeleteRating();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="ghost" aria-label={t("review.delete")}>
          <TrashIcon />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("review.deleteTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("review.deleteBody", {
              score: formatScore(rating.final, currentLocale()),
              date: dateOf(rating.createdAt),
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("meu.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => remove.mutate(rating.id)}>
            {t("review.deleteButton")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
