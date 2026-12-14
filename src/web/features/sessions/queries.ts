import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  ListSessionsQuery,
  LogSessionInput,
  LogSessionResult,
  UpdateSessionInput,
} from "@shared/sessions";
import { todayIn } from "@shared/dates";
import { reachedStreakMilestone } from "@/features/audio/sound-events";
import type { SoundName } from "@/features/audio/sounds";
import { useSound } from "@/features/audio/use-sound";
import { useSessionNoteDialog } from "./session-note-dialog-store";
import {
  currentUserId,
  enqueue,
  findGame,
  isConnectionError,
  mustQueue,
  newClientId,
  requestOptions,
} from "@/features/offline/actions";
import { api, unwrap } from "@/lib/api";
import { i18n } from "@/lib/i18n";
import { formatMinutes } from "@/lib/format";
import { libraryKeys } from "@/features/library/queries";
import { type Outcome, queued, toastQueued } from "@/features/offline/outcome";
import { statsKeys } from "@/features/stats/queries";
import { timerKeys } from "@/features/timer/queries";
import { onError } from "@/lib/queries";

export const sessionKeys = {
  all: ["sessions"] as const,
  list: (filters: ListSessionsQuery) => [...sessionKeys.all, "list", filters] as const,
};

export const sessionsQuery = (filters: ListSessionsQuery = {}) =>
  queryOptions({
    queryKey: sessionKeys.list(filters),
    queryFn: async () =>
      (
        await unwrap(
          api.sessions.$get({
            query: {
              ...(filters.gameId && { gameId: String(filters.gameId) }),
              ...(filters.from && { from: filters.from }),
              ...(filters.to && { to: filters.to }),
              ...(filters.limit && { limit: String(filters.limit) }),
            },
          }),
        )
      ).sessions,
  });

/** Sons de uma sessão gravada (timer parado ou registro manual). */
export function sessionSavedSounds(result: LogSessionResult): SoundName[] {
  return [
    "session-stop",
    ...(reachedStreakMilestone(result.streak) ? ["streak-milestone" as const] : []),
  ];
}

/** Com `noteAction`, o toast oferece "Anotar onde parei" (no "Parei" do timer). */
export function toastSessionSaved(result: LogSessionResult, { noteAction = false } = {}) {
  const { session, dayTotalMinutes, statusChangedTo } = result;
  toast.success(
    i18n.t("toast.saved", {
      ns: "sessions",
      time: formatMinutes(session.minutes),
      game: session.gameName,
    }),
    {
      description: [
        i18n.t("toast.dayTotal", { ns: "sessions", time: formatMinutes(dayTotalMinutes) }),
        statusChangedTo &&
          i18n.t("toast.nowIn", {
            ns: "sessions",
            status: i18n.t(`status.${statusChangedTo}`, { ns: "common" }),
          }),
      ]
        .filter(Boolean)
        .join(" · "),
      // Mais tempo na tela para dar tempo de clicar.
      ...(noteAction && {
        duration: 10_000,
        action: {
          label: i18n.t("toast.whereStopped", { ns: "sessions" }),
          onClick: () =>
            useSessionNoteDialog.getState().openFor({
              sessionId: session.id,
              gameName: session.gameName,
              note: session.note ?? "",
            }),
        },
      }),
    },
  );
}

/** Sessões mudam totais da biblioteca, as estatísticas e o timer. */
export function invalidateGameData(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: timerKeys.all }),
    queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
    queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
    queryClient.invalidateQueries({ queryKey: statsKeys.all }),
  ]);
}

/**
 * Registrar sessão. Sem conexão (ou com algo do usuário ainda na fila), vai para a fila offline
 * com um `clientId`; se a requisição falhar por conexão, também. O mesmo `clientId` vai nas duas
 * tentativas, então o servidor nunca grava duas vezes.
 */
export function useLogSession() {
  const queryClient = useQueryClient();
  const { playMostImportant } = useSound();
  return useMutation({
    networkMode: "always",
    mutationFn: async (input: LogSessionInput): Promise<Outcome<LogSessionResult>> => {
      const userId = currentUserId(queryClient);
      // O dia vai sempre explícito: sincronizada amanhã, a sessão continua sendo de hoje.
      const json = { ...input, playedOn: input.playedOn ?? todayIn(), clientId: newClientId() };
      const queue = (owner: string) => {
        enqueue(
          owner,
          { kind: "log", game: findGame(queryClient, input.gameId), input: json },
          {
            id: json.clientId,
          },
        );
        return queued();
      };
      if (userId && mustQueue(userId)) return queue(userId);
      try {
        const result = await unwrap(api.sessions.$post({ json }, requestOptions()));
        return { queued: false, result };
      } catch (error) {
        if (userId && isConnectionError(error)) return queue(userId);
        throw error;
      }
    },
    onSuccess: (outcome, input) => {
      if (outcome.queued) {
        playMostImportant(["session-stop"]);
        const game = findGame(queryClient, input.gameId);
        toastQueued(
          outcome,
          i18n.t("toast.queued", {
            ns: "sessions",
            time: formatMinutes(input.minutes),
            game: game.name,
          }),
        );
        return;
      }
      playMostImportant(sessionSavedSounds(outcome.result));
      toastSessionSaved(outcome.result);
      return invalidateGameData(queryClient);
    },
    onError,
  });
}

export function useUpdateSession({ successMessage }: { successMessage?: string } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: UpdateSessionInput }) =>
      (await unwrap(api.sessions[":id"].$patch({ param: { id: String(id) }, json: patch })))
        .session,
    onSuccess: () => {
      toast.success(successMessage ?? i18n.t("toast.updated", { ns: "sessions" }));
      return invalidateGameData(queryClient);
    },
    onError,
  });
}

/** "Onde parei" na última sessão de um jogo (sem saber o id da sessão). */
export function useNoteLastSession({ successMessage }: { successMessage?: string } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ gameId, note }: { gameId: number; note: string }) =>
      (
        await unwrap(
          api.library[":gameId"]["last-note"].$put({
            param: { gameId: String(gameId) },
            json: { note },
          }),
        )
      ).session,
    onSuccess: () => {
      toast.success(successMessage ?? i18n.t("toast.updated", { ns: "sessions" }));
      return invalidateGameData(queryClient);
    },
    onError,
  });
}

export function useDeleteSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) =>
      (await unwrap(api.sessions[":id"].$delete({ param: { id: String(id) } }))).deleted,
    onSuccess: (deleted) => {
      toast.success(
        i18n.t("toast.deleted", { ns: "sessions", time: formatMinutes(deleted.minutes) }),
      );
      return invalidateGameData(queryClient);
    },
    onError,
  });
}
