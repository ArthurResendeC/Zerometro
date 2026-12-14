import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { RatingInput } from "@shared/ratings";
import type { LibraryItem } from "@shared/library";
import { ratingSavedSounds } from "@/features/audio/sound-events";
import { useSound } from "@/features/audio/use-sound";
import { api, unwrap } from "@/lib/api";
import { libraryKeys, setLibraryItem } from "@/features/library/queries";
import { statsKeys } from "@/features/stats/queries";
import { onError } from "@/lib/queries";
import { tNs } from "@/lib/i18n";

export const ratingKeys = {
  all: ["ratings"] as const,
  list: (gameId: number) => [...ratingKeys.all, "list", gameId] as const,
  template: (gameId: number | null) => [...ratingKeys.all, "template", gameId] as const,
};

/** Critérios, preset sugerido, ajustes, calibragem e a última avaliação do jogo. */
export const ratingTemplateQuery = (gameId: number | null) =>
  queryOptions({
    queryKey: ratingKeys.template(gameId),
    queryFn: async () =>
      (
        await unwrap(
          api.ratings.template.$get({ query: gameId === null ? {} : { gameId: String(gameId) } }),
        )
      ).template,
  });

export const gameRatingsQuery = (gameId: number) =>
  queryOptions({
    queryKey: ratingKeys.list(gameId),
    queryFn: async () =>
      (await unwrap(api.library[":gameId"].ratings.$get({ param: { gameId: String(gameId) } })))
        .ratings,
  });

/** A nota muda o item (cache da final), as avaliações, o perfil e os recordes. */
function invalidateRatings(queryClient: ReturnType<typeof useQueryClient>, item: LibraryItem) {
  setLibraryItem(queryClient, item);
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
    queryClient.invalidateQueries({ queryKey: ratingKeys.all }),
    queryClient.invalidateQueries({ queryKey: statsKeys.all }),
  ]);
}

export function useCreateRating(gameId: number) {
  const queryClient = useQueryClient();
  const { playMostImportant } = useSound();
  return useMutation({
    mutationFn: (input: RatingInput) =>
      unwrap(
        api.library[":gameId"].ratings.$post({ param: { gameId: String(gameId) }, json: input }),
      ),
    onSuccess: ({ rating, item }) => {
      playMostImportant(ratingSavedSounds(rating.final));
      return invalidateRatings(queryClient, item);
    },
    onError,
  });
}

export function useDeleteRating() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => unwrap(api.ratings[":id"].$delete({ param: { id: String(id) } })),
    onSuccess: ({ item }) => {
      toast.success(tNs("misc", "rating.deleted"));
      return invalidateRatings(queryClient, item);
    },
    onError,
  });
}
