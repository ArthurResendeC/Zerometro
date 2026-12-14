import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  AddToLibraryInput,
  LibraryItem,
  LibraryListQuery,
  UpdateLibraryEntryInput,
} from "@shared/library";
import type { UpdateLibraryEntryResult } from "@shared/library";
import type { SoundName } from "@/features/audio/sounds";
import { useSound } from "@/features/audio/use-sound";
import { isOffline } from "@/features/offline/actions";
import { ApiError, api, unwrap } from "@/lib/api";
import { invalidateGameData } from "@/features/sessions/queries";
import { statsKeys } from "@/features/stats/queries";
import { onError } from "@/lib/queries";
import { i18n } from "@/lib/i18n";
import { statusName } from "@/lib/labels";

export const libraryKeys = {
  all: ["library"] as const,
  list: (filters: LibraryListQuery) => [...libraryKeys.all, "list", filters] as const,
  item: (gameId: number) => [...libraryKeys.all, "item", gameId] as const,
  byIgdb: (igdbId: number) => [...libraryKeys.all, "igdb", igdbId] as const,
};

export const libraryListQuery = (filters: LibraryListQuery = {}) =>
  queryOptions({
    queryKey: libraryKeys.list(filters),
    queryFn: () =>
      unwrap(
        api.library.$get({
          query: {
            ...(filters.status && { status: filters.status }),
            ...(filters.displayState && { displayState: filters.displayState }),
            ...(filters.q && { q: filters.q }),
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

export const libraryItemQuery = (gameId: number) =>
  queryOptions({
    queryKey: libraryKeys.item(gameId),
    queryFn: async () =>
      (await unwrap(api.library[":gameId"].$get({ param: { gameId: String(gameId) } }))).item,
  });

/** O jogo na biblioteca pelo id do IGDB; null se não estiver nela. */
export const libraryByIgdbQuery = (igdbId: number) =>
  queryOptions({
    queryKey: libraryKeys.byIgdb(igdbId),
    queryFn: async () =>
      (await unwrap(api.library.igdb[":igdbId"].$get({ param: { igdbId: String(igdbId) } }))).item,
  });

/** Dados do IGDB para a aba "Sobre" (o servidor guarda por 1 dia). */
export const gamePageQuery = (igdbId: number) =>
  queryOptions({
    queryKey: ["igdb", "game", igdbId],
    queryFn: async () =>
      (await unwrap(api.igdb.games[":igdbId"].$get({ param: { igdbId: String(igdbId) } }))).game,
    staleTime: 60 * 60_000,
    // 404 (jogo inexistente) e 503 (IGDB não configurado) não melhoram tentando de novo.
    retry: (failures, error) =>
      !(error instanceof ApiError && (error.status === 404 || error.status === 503)) &&
      failures < 2,
  });

export const igdbSearchQuery = (q: string) =>
  queryOptions({
    queryKey: ["igdb", "search", q],
    queryFn: async () => (await unwrap(api.igdb.search.$get({ query: { q } }))).results,
    enabled: q.trim().length >= 2,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });

export function useAddToLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AddToLibraryInput) =>
      (await unwrap(api.library.$post({ json: input }))).item,
    onSuccess: (item) => {
      toast.success(
        i18n.t("status.addedTo", {
          ns: "common",
          name: item.name,
          status: statusName(item.status),
        }),
      );
      setLibraryItem(queryClient, item);
      return queryClient.invalidateQueries({ queryKey: libraryKeys.all });
    },
    onError,
  });
}

/** O item aparece por duas chaves: pelo id interno e pelo id do IGDB (página do jogo). */
export function setLibraryItem(queryClient: ReturnType<typeof useQueryClient>, item: LibraryItem) {
  queryClient.setQueryData(libraryKeys.item(item.gameId), item);
  queryClient.setQueryData(libraryKeys.byIgdb(item.igdbId), item);
}

function patchLibraryEntry(gameId: number, patch: UpdateLibraryEntryInput) {
  return unwrap(api.library[":gameId"].$patch({ param: { gameId: String(gameId) }, json: patch }));
}

/** Sons de uma mudança na biblioteca, pelo que o servidor confirmou. */
function libraryChangeSounds({ item, previousStatus }: UpdateLibraryEntryResult): SoundName[] {
  const finishedNow = item.status === "finished" && previousStatus !== "finished";
  // TODO(audio): metas anuais ainda não existem. Quando existirem, a API deve devolver os zerados
  // do ano antes/depois e a meta; se passou de abaixo para igual ou acima dela → "goal-reached".
  return finishedNow ? ["game-finished"] : [];
}

/** Formulário da página do jogo (select de status, nota, datas...). */
export function useUpdateLibraryEntry(gameId: number) {
  const queryClient = useQueryClient();
  const { playMostImportant } = useSound();
  return useMutation({
    mutationFn: (patch: UpdateLibraryEntryInput) => patchLibraryEntry(gameId, patch),
    onSuccess: (result) => {
      playMostImportant(libraryChangeSounds(result));
      setLibraryItem(queryClient, result.item);
      // Status, nota e compra entram nas estatísticas (zerados, perfil, comprei × zerei).
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
        queryClient.invalidateQueries({ queryKey: statsKeys.all }),
      ]);
    },
    onError,
  });
}

export function useRemoveFromLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (gameId: number) =>
      (await unwrap(api.library[":gameId"].$delete({ param: { gameId: String(gameId) } }))).removed,
    onSuccess: (removed) => {
      toast.success(`${removed.name} removido da biblioteca`);
      queryClient.removeQueries({ queryKey: libraryKeys.item(removed.gameId) });
      // A página do jogo continua aberta, agora como "fora da biblioteca".
      queryClient.setQueriesData<LibraryItem | null>(
        { queryKey: [...libraryKeys.all, "igdb"] },
        (old) => (old?.gameId === removed.gameId ? null : old),
      );
      return invalidateGameData(queryClient);
    },
    onError,
  });
}

type LibraryListData = Awaited<ReturnType<ReturnType<typeof libraryListQuery>["queryFn"] & {}>>;

/**
 * Reordena a fila de Próximos (arrastar na página de previsão). Otimista: as listas da
 * biblioteca já mostram a ordem nova e voltam atrás se o servidor recusar. Só online.
 */
export function useReorderQueue() {
  const queryClient = useQueryClient();
  const listKey = [...libraryKeys.all, "list"];
  return useMutation({
    mutationFn: async (gameIds: number[]) => {
      if (isOffline()) throw new Error("Sem conexão: a ordem da fila só muda online");
      return (await unwrap(api.library.queue.$put({ json: { gameIds } }))).items;
    },
    onMutate: async (gameIds) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueriesData<LibraryListData>({ queryKey: listKey });
      const positions = new Map(gameIds.map((id, i) => [id, i + 1]));
      queryClient.setQueriesData<LibraryListData>({ queryKey: listKey }, (data) =>
        data
          ? {
              ...data,
              items: data.items.map((item) =>
                positions.has(item.gameId)
                  ? { ...item, queuePosition: positions.get(item.gameId)! }
                  : item,
              ),
            }
          : data,
      );
      return { previous };
    },
    onError: (error, _gameIds, context) => {
      for (const [key, data] of context?.previous ?? []) queryClient.setQueryData(key, data);
      onError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
  });
}
