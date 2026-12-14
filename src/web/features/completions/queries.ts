import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { MarkCompletedInput } from "@shared/completions";
import { useSound } from "@/features/audio/use-sound";
import { api, unwrap } from "@/lib/api";
import { libraryKeys, setLibraryItem } from "@/features/library/queries";
import { statsKeys } from "@/features/stats/queries";
import { onError } from "@/lib/queries";
import { i18n, tNs } from "@/lib/i18n";
import { completionTypeName, statusName } from "@/lib/labels";

const completionKeys = {
  all: ["completions"] as const,
  list: (gameId: number) => [...completionKeys.all, gameId] as const,
};

export const completionsQuery = (gameId: number) =>
  queryOptions({
    queryKey: completionKeys.list(gameId),
    queryFn: async () =>
      (await unwrap(api.library[":gameId"].completions.$get({ param: { gameId: String(gameId) } })))
        .completions,
  });

/** Conclusões mudam o item (selo, pós-jogo, progresso), a lista e os zerados das estatísticas. */
function invalidateCompletions(queryClient: ReturnType<typeof useQueryClient>, gameId: number) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
    queryClient.invalidateQueries({ queryKey: completionKeys.list(gameId) }),
    queryClient.invalidateQueries({ queryKey: statsKeys.all }),
  ]);
}

/** `rateAction`: botão "Avaliar" no toast da conclusão registrada. */
export function useMarkCompleted(
  gameId: number,
  { rateAction }: { rateAction?: { label: string; onClick: () => void } } = {},
) {
  const queryClient = useQueryClient();
  const { playMostImportant } = useSound();
  return useMutation({
    mutationFn: (input: MarkCompletedInput) =>
      unwrap(
        api.library[":gameId"].completions.$post({
          param: { gameId: String(gameId) },
          json: input,
        }),
      ),
    onSuccess: ({ completion, item, previousStatus }) => {
      playMostImportant(["game-finished"]);
      const where =
        item.status !== previousStatus
          ? i18n.t("completion.moved", { ns: "common", status: statusName(item.status) })
          : item.displayState === "postgame"
            ? i18n.t("completion.postgame", { ns: "common" })
            : null;
      toast.success(
        i18n.t("completion.registered", {
          ns: "common",
          game: item.name,
          type: completionTypeName(completion.type),
        }),
        {
          description: where ?? undefined,
          ...(rateAction && { action: rateAction, duration: 10_000 }),
        },
      );
      setLibraryItem(queryClient, item);
      return invalidateCompletions(queryClient, gameId);
    },
    onError,
  });
}

export function useRemoveCompletion(gameId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      unwrap(api.completions[":id"].$delete({ param: { id: String(id) } })),
    onSuccess: ({ item }) => {
      toast.success(tNs("misc", "completion.deleted"));
      setLibraryItem(queryClient, item);
      return invalidateCompletions(queryClient, gameId);
    },
    onError,
  });
}
