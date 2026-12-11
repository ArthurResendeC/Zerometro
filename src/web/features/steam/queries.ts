import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  type LinkSteamProfileInput,
  STEAM_SYNC_GAMES_BATCH,
  type SteamAutoSyncState,
  type SteamImportInput,
  type SteamLibrarySyncRun,
} from "@shared/steam";
import {
  autoSyncMessage,
  gameSyncMessage,
  librarySyncMessage,
  importMessage,
} from "@/features/steam/sync-messages";
import { api, unwrap } from "@/lib/api";
import { achievementKeys, setGameAchievements } from "@/features/achievements/queries";
import { libraryKeys, setLibraryItem } from "@/features/library/queries";
import { sessionKeys } from "@/features/sessions/queries";
import { statsKeys } from "@/features/stats/queries";
import { onError } from "@/lib/queries";

const steamKeys = {
  profile: ["steam", "profile"] as const,
  importPreview: ["steam", "import"] as const,
};

export const steamProfileQuery = () =>
  queryOptions({
    queryKey: steamKeys.profile,
    queryFn: () => unwrap(api.steam.profile.$get()),
    staleTime: 5 * 60_000,
  });

export function useLinkSteamProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LinkSteamProfileInput) => unwrap(api.steam.profile.$put({ json: input })),
    onSuccess: (data) => {
      queryClient.setQueryData(steamKeys.profile, data);
      if (data.profile) toast.success(`Steam conectada: ${data.profile.name}`);
    },
    onError,
  });
}

export function useUnlinkSteamProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.steam.profile.$delete()),
    onSuccess: (data) => {
      queryClient.setQueryData(steamKeys.profile, data);
      toast.success("Steam desconectada");
    },
    onError,
  });
}

/** Sincroniza um jogo; o item e as conquistas voltam atualizados na resposta. */
export function useSyncSteamGame(gameId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      unwrap(api.library[":gameId"].steam.sync.$post({ param: { gameId: String(gameId) } })),
    onSuccess: ({ sync, item, achievements }) => {
      const { title, description } = gameSyncMessage(sync);
      toast.success(title, { description });
      setLibraryItem(queryClient, item);
      // Deu certo: o servidor limpou o erro da automática.
      setAutoSyncState(queryClient, (auto) => auto && { ...auto, lastError: null });
      return Promise.all([
        setGameAchievements(queryClient, gameId, achievements),
        // O jogado na Steam desde a última vez pode ter virado sessão.
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
        queryClient.invalidateQueries({ queryKey: statsKeys.all }),
      ]);
    },
    onError,
  });
}

/** De quanto em quanto tempo o app pergunta como vai o "Sincronizar tudo". */
const STEAM_SYNC_POLL_MS = 1500;

/**
 * "Sincronizar tudo": o servidor roda em segundo plano (uma biblioteca grande leva minutos) e o
 * app acompanha até acabar. Fechar a página não interrompe; clicar de novo retoma a mesma rodada.
 */
export function useSyncSteamLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ onProgress }: { onProgress: (run: SteamLibrarySyncRun) => void }) => {
      let run = await unwrap(api.steam.sync.$post());
      onProgress(run);
      while (run.status === "running") {
        // Uma pergunta de cada vez, de propósito.
        // oxlint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, STEAM_SYNC_POLL_MS));
        // oxlint-disable-next-line no-await-in-loop
        const latest = (await unwrap(api.steam.sync.$get())).run;
        if (!latest)
          throw new Error("O servidor reiniciou no meio da sincronização. Tente de novo.");
        run = latest;
        onProgress(run);
      }
      if (run.status === "failed" || !run.result) {
        // O erro também fica nos Ajustes (ex.: até quando a Steam pediu pausa).
        void queryClient.invalidateQueries({ queryKey: steamKeys.profile });
        throw new Error(run.error ?? "A sincronização com a Steam falhou");
      }
      return run.result;
    },
    onSuccess: (sync) => {
      const { title, description } = librarySyncMessage(sync);
      toast.success(title, { description });
      // O servidor zerou o relógio da automática.
      setAutoSyncState(queryClient, () => ({ lastRunAt: sync.syncedAt, lastError: null }));
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
        queryClient.invalidateQueries({ queryKey: achievementKeys.all }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
        queryClient.invalidateQueries({ queryKey: statsKeys.all }),
      ]);
    },
    onError,
  });
}

/** Os jogos da conta Steam que ainda não estão na biblioteca (só com o diálogo aberto). */
export const steamImportPreviewQuery = () =>
  queryOptions({
    queryKey: steamKeys.importPreview,
    queryFn: () => unwrap(api.steam.import.$get()),
    // A conta e a biblioteca mudam por fora: sempre de novo ao abrir.
    staleTime: 0,
    gcTime: 60_000,
  });

export interface SteamImportProgress {
  /** Jogos que já tiveram as conquistas e as horas buscadas. */
  done: number;
  total: number;
}

/**
 * Importa os jogos escolhidos e, em seguida, busca as conquistas e as horas deles em lotes (cada
 * lote é um pedido curto, e dá para mostrar o progresso). Se um lote falhar, para por ali: a
 * sincronização automática termina os que faltaram.
 */
export function useImportSteamGames() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      input,
      onProgress,
    }: {
      input: SteamImportInput;
      onProgress: (progress: SteamImportProgress) => void;
    }) => {
      const result = await unwrap(api.steam.import.$post({ json: input }));
      const ids = result.added.map((a) => a.gameId);
      let newUnlocks = 0;
      let interrupted = false;
      onProgress({ done: 0, total: ids.length });
      for (let i = 0; i < ids.length; i += STEAM_SYNC_GAMES_BATCH) {
        const gameIds = ids.slice(i, i + STEAM_SYNC_GAMES_BATCH);
        try {
          // Um lote de cada vez: o servidor já vai no ritmo da Steam.
          // oxlint-disable-next-line no-await-in-loop
          const sync = await unwrap(api.steam.sync.games.$post({ json: { gameIds } }));
          newUnlocks += sync.newUnlocks;
        } catch {
          interrupted = true;
          break;
        }
        onProgress({ done: Math.min(i + gameIds.length, ids.length), total: ids.length });
      }
      return { ...result, newUnlocks, interrupted };
    },
    onSuccess: (result) => {
      const { title, description } = importMessage(result);
      toast.success(title, { description });
    },
    onError,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: steamKeys.importPreview }),
        queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
        queryClient.invalidateQueries({ queryKey: achievementKeys.all }),
        queryClient.invalidateQueries({ queryKey: statsKeys.all }),
      ]),
  });
}

/**
 * Sincronização automática (ao abrir o app). Silenciosa: só avisa se trouxe conquistas novas, e
 * erros ficam no estado (aparecem nos Ajustes) em vez de virar toast.
 */
export function useAutoSyncSteam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.steam.sync.auto.$post()),
    onSuccess: (sync) => {
      setAutoSyncState(queryClient, () => sync.state);
      if (sync.games.length === 0) return;
      const message = autoSyncMessage(sync);
      if (message) toast.success(message.title, { description: message.description });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
        queryClient.invalidateQueries({ queryKey: achievementKeys.all }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
        queryClient.invalidateQueries({ queryKey: statsKeys.all }),
      ]);
    },
  });
}

function setAutoSyncState(
  queryClient: ReturnType<typeof useQueryClient>,
  update: (auto: SteamAutoSyncState | null) => SteamAutoSyncState | null,
) {
  // O queryKey do queryOptions carrega o tipo da resposta.
  queryClient.setQueryData(steamProfileQuery().queryKey, (data) =>
    data ? { ...data, auto: update(data.auto) } : data,
  );
}
