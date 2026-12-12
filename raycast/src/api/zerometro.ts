import { api, type ApiOptions } from "./client";
import type { LibraryList, StartTimerResult, StopTimerResult, TimerState } from "./types";

type Options = Pick<ApiOptions, "interactive">;

export const getTimer = (options?: Options) => api<TimerState>("/timer", options);

export const startTimer = (gameId: number, replaceActive = false) =>
  api<StartTimerResult>("/timer/start", { method: "POST", body: { gameId, replaceActive } });

export const stopTimer = () => api<StopTimerResult>("/timer/stop", { method: "POST", body: {} });

export const listLibrary = () => api<LibraryList>("/library");
