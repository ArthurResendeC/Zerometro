import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  StartTimerInput,
  StartTimerResult,
  StopTimerInput,
  StopTimerResult,
} from "@shared/timer";
import { DEFAULT_TIME_ZONE, nextOccurrence, zonedParts } from "@shared/dates";
import { reachedStreakMilestone } from "@/features/audio/sound-events";
import { useSound } from "@/features/audio/use-sound";
import {
  currentTimer,
  currentUserId,
  discardQueued,
  enqueue,
  findGame,
  gameOf,
  isConnectionError,
  mustQueue,
  newClientId,
  requestOptions,
  serverNow,
} from "@/features/offline/actions";
import { ApiError, api, unwrap } from "@/lib/api";
import { formatMinutes } from "@/lib/format";
import { type Outcome, queued, toastQueued } from "@/features/offline/outcome";
import {
  invalidateGameData,
  sessionSavedSounds,
  toastSessionSaved,
} from "@/features/sessions/queries";
import { onError } from "@/lib/queries";
import { i18n, tNs } from "@/lib/i18n";
import { statusName } from "@/lib/labels";

export const timerKeys = { all: ["timer"] as const };

export const timerQuery = () =>
  queryOptions({
    queryKey: timerKeys.all,
    queryFn: async () => {
      const state = await unwrap(api.timer.$get());
      // Diferença entre o relógio do servidor e o do aparelho, para o cronômetro não mentir.
      return { ...state, clockOffsetMs: Date.parse(state.now) - Date.now() };
    },
    // Pega timers iniciados em outro aparelho (além do refetch ao focar a janela).
    refetchInterval: 60_000,
  });

/** Como `TimerActiveError` do servidor, para o "Trocar de jogo" funcionar igual offline. */
function timerActiveError(gameName: string, startedAt: string) {
  const since = zonedParts(new Date(startedAt), DEFAULT_TIME_ZONE).time;
  return new ApiError(
    409,
    "timer_active",
    tNs("misc", "timer.activeError", { game: gameName, since }),
  );
}

const noTimerError = () => new ApiError(404, "not_found", tNs("misc", "timer.none"));

type StartOutcome =
  | Outcome<StartTimerResult>
  | { queued: true; offline: boolean; alreadyRunning: boolean; gameName: string };

export function useStartTimer() {
  const queryClient = useQueryClient();
  const { playMostImportant } = useSound();
  const mutation = useMutation({
    networkMode: "always",
    mutationFn: async (input: StartTimerInput): Promise<StartOutcome> => {
      const userId = currentUserId(queryClient);
      const clientId = newClientId();
      const clickedAt = serverNow(queryClient);
      const queue = (owner: string): StartOutcome => {
        const current = currentTimer(queryClient);
        const game = findGame(queryClient, input.gameId);
        if (current?.gameId === input.gameId) {
          return { ...queued(), alreadyRunning: true, gameName: game.name };
        }
        if (current && !input.replaceActive)
          throw timerActiveError(current.gameName, current.startedAt);
        enqueue(
          owner,
          {
            kind: "timer.start",
            game,
            input: {
              gameId: input.gameId,
              startedAt: clickedAt.toISOString(),
              clientId,
              replaceActive: true,
            },
          },
          { id: clientId },
        );
        return { ...queued(), alreadyRunning: false, gameName: game.name };
      };
      if (userId && mustQueue(userId)) return queue(userId);
      try {
        const result = await unwrap(
          api.timer.start.$post({ json: { ...input, clientId } }, requestOptions()),
        );
        return { queued: false, result };
      } catch (error) {
        if (userId && isConnectionError(error)) return queue(userId);
        throw error;
      }
    },
    onSuccess: (outcome) => {
      if (outcome.queued) {
        if ("alreadyRunning" in outcome && !outcome.alreadyRunning) {
          playMostImportant(["session-start"]);
          toastQueued(outcome, `Valendo! Bom jogo de ${outcome.gameName}`);
        }
        return;
      }
      const { result } = outcome;
      if (result.stopped) toastStopped(result.stopped);
      if (!result.alreadyRunning) {
        // Trocar de jogo encerra o anterior: se isso bateu um marco da ofensiva, o marco ganha.
        const stopped = result.stopped && !result.stopped.discarded ? result.stopped : null;
        playMostImportant([
          "session-start",
          stopped && reachedStreakMilestone(stopped.streak) && "streak-milestone",
        ]);
        toast.success(`Valendo! Bom jogo de ${result.active.gameName}`, {
          description: result.statusChangedTo
            ? i18n.t("status.nowIn", { ns: "common", status: statusName(result.statusChangedTo) })
            : undefined,
        });
      }
      return invalidateGameData(queryClient);
    },
    onError: (error, input) => {
      // Outro jogo rodando: oferece a troca em vez de só mostrar o erro.
      if (error instanceof ApiError && error.code === "timer_active") {
        toast.warning(error.message, {
          action: {
            label: "Trocar de jogo",
            onClick: () => mutation.mutate({ ...input, replaceActive: true }),
          },
        });
        return;
      }
      onError(error);
    },
  });
  return mutation;
}

function toastStopped(result: StopTimerResult) {
  if (result.discarded) toast.info(tNs("misc", "timer.discarded", { game: result.gameName }));
  else toastSessionSaved(result, { noteAction: true });
}

type StopOutcome =
  | Outcome<StopTimerResult>
  | { queued: true; offline: boolean; gameName: string; minutes: number };

export function useStopTimer() {
  const queryClient = useQueryClient();
  const { playMostImportant } = useSound();
  return useMutation({
    networkMode: "always",
    mutationFn: async (input: StopTimerInput): Promise<StopOutcome> => {
      const userId = currentUserId(queryClient);
      const current = currentTimer(queryClient);
      const clickedAt = serverNow(queryClient);
      const queue = (owner: string): StopOutcome => {
        if (!current) throw noTimerError();
        const start = new Date(current.startedAt);
        const end = input.endTime
          ? nextOccurrence(start, input.endTime, DEFAULT_TIME_ZONE)
          : clickedAt;
        const minutes = Math.round((end.getTime() - start.getTime()) / 60_000);
        if (current.pending && minutes < 1 && current.outboxId) {
          // Nem chegou ao servidor e durou menos de 1 minuto: some da fila (como o descarte de lá).
          discardQueued(current.outboxId);
        } else {
          enqueue(
            owner,
            {
              kind: "timer.stop",
              game: gameOf(current),
              startedAt: current.startedAt,
              input: {
                target: current.target,
                endedAt: end.toISOString(),
                ...(input.note !== undefined && { note: input.note }),
              },
            },
            { dependsOn: current.outboxId },
          );
        }
        return { ...queued(), gameName: current.gameName, minutes };
      };
      if (userId && mustQueue(userId)) return queue(userId);
      try {
        const target = current && !current.pending ? { target: current.target } : {};
        const result = await unwrap(
          api.timer.stop.$post({ json: { ...input, ...target } }, requestOptions()),
        );
        return { queued: false, result };
      } catch (error) {
        if (userId && isConnectionError(error)) return queue(userId);
        throw error;
      }
    },
    onSuccess: (outcome) => {
      if (outcome.queued) {
        playMostImportant(["session-stop"]);
        if (!("gameName" in outcome)) return;
        if (outcome.minutes < 1) {
          toast.info(tNs("misc", "timer.discarded", { game: outcome.gameName }));
        } else {
          toastQueued(
            outcome,
            `${formatMinutes(outcome.minutes)} de ${outcome.gameName} guardados no aparelho`,
          );
        }
        return;
      }
      const { result } = outcome;
      // Sessão de menos de 1 minuto é descartada, mas o usuário parou o timer: toca o "parei".
      playMostImportant(result.discarded ? ["session-stop"] : sessionSavedSounds(result));
      toastStopped(result);
      return invalidateGameData(queryClient);
    },
    onError,
  });
}

export function useCancelTimer() {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: async (): Promise<{ gameName: string; queued: boolean }> => {
      const userId = currentUserId(queryClient);
      const current = currentTimer(queryClient);
      const queue = (owner: string) => {
        if (!current) throw noTimerError();
        // Timer que nem chegou ao servidor: basta tirar o início da fila.
        if (current.pending && current.outboxId) discardQueued(current.outboxId);
        else
          enqueue(owner, { kind: "timer.cancel", game: gameOf(current), target: current.target });
        return { gameName: current.gameName, queued: true };
      };
      if (userId && mustQueue(userId)) return queue(userId);
      try {
        const query = current && !current.pending ? { id: String(current.id) } : {};
        const { cancelled } = await unwrap(api.timer.$delete({ query }, requestOptions()));
        return { gameName: cancelled.gameName, queued: false };
      } catch (error) {
        if (userId && isConnectionError(error)) return queue(userId);
        throw error;
      }
    },
    onSuccess: ({ gameName, queued: wasQueued }) => {
      toast.info(`Timer de ${gameName} descartado`);
      if (!wasQueued) return invalidateGameData(queryClient);
    },
    onError,
  });
}
