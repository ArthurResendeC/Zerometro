import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

// Como a aba Sessões mostra a linha do tempo neste aparelho (estado de UI, não vai para o servidor).

export const sessionsViews = ["ruler", "feed"] as const;
export type SessionsView = (typeof sessionsViews)[number];

interface SessionsViewState {
  view: SessionsView;
  setView: (view: SessionsView) => void;
}

export const useSessionsView = create<SessionsViewState>()(
  persist(
    (set) => ({
      view: "ruler",
      setView: (view) => set({ view }),
    }),
    {
      name: "zerometro:sessions-view",
      // O localStorage pode estar bloqueado (aba anônima): aí a escolha só não fica salva.
      storage: createJSONStorage(() => localStorage),
      partialize: ({ view }) => ({ view }),
      merge: (persisted, current) => ({
        ...current,
        view: z
          .object({ view: z.enum(sessionsViews) })
          .catch({ view: "ruler" })
          .parse(persisted ?? {}).view,
      }),
    },
  ),
);
