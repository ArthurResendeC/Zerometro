import { api } from "./client";
import type { LibraryList, StartTimerResult, StopTimerResult, TimerState } from "./types";

export const getTimer = () => api<TimerState>("/timer");

export const startTimer = (gameId: number, replaceActive = false) =>
  api<StartTimerResult>("/timer/start", { method: "POST", body: { gameId, replaceActive } });

export const stopTimer = () => api<StopTimerResult>("/timer/stop", { method: "POST", body: {} });

export const listLibrary = () => api<LibraryList>("/library");
