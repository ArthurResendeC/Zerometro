import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type {
  LinkPsnInput,
  PsnCredentialStatus,
  PsnImportInput,
  PsnStatus,
  PsnSync,
  SetPsnCredentialInput,
} from "@shared/psn";
import { api, unwrap } from "@/lib/api";
import { formatMinutes } from "@/lib/format";
import { achievementKeys } from "@/features/achievements/queries";
import { libraryKeys } from "@/features/library/queries";
import { sessionKeys } from "@/features/sessions/queries";
import { statsKeys } from "@/features/stats/queries";
import { tNs } from "@/lib/i18n";

// A PlayStation: o PSN ID de quem usa o app (/api/psn) e a credencial do servidor (/api/admin/psn,
// só o admin).

const psnKeys = {
  all: ["psn"] as const,
  status: ["psn", "status"] as const,
  importPreview: ["psn", "import"] as const,
  credential: ["admin", "psn"] as const,
};

const onError = (error: Error) => toast.error(error.message);

/** Enquanto uma rodada roda no servidor, o app pergunta de tempos em tempos como vai. */
const RUN_POLL_MS = 1500;

const psnStatusQuery = () =>
  queryOptions({
    queryKey: psnKeys.status,
    queryFn: () => unwrap(api.psn.$get()),
    staleTime: 5 * 60_000,
    refetchInterval: (query) => (query.state.data?.run?.status === "running" ? RUN_POLL_MS : false),
  });

const trophiesText = (n: number) =>
  n === 0 ? tNs("misc", "psn.trophiesNone") : tNs("misc", "psn.trophies", { count: n });

function psnSyncMessage(sync: PsnSync): { title: string; description?: string } {
  const minutes = sync.games.reduce((sum, g) => sum + g.sessionMinutes, 0);
  const linked = sync.games.filter((g) => g.linkedSet).length;
  const failed = sync.games.filter((g) => g.error);
  const description = [
    linked > 0 && tNs("misc", "psn.linked", { count: linked }),
    minutes > 0 && tNs("misc", "psn.sessions", { time: formatMinutes(minutes) }),
    failed.length > 0 &&
      tNs("misc", "psn.failed", {
        count: failed.length,
        names: failed.map((g) => g.name).join(", "),
      }),
  ]
    .filter(Boolean)
    .join(" · ");
  const title = `PlayStation sincronizada: ${trophiesText(sync.newUnlocks)}`;
  return description ? { title, description } : { title };
}

/**
 * O status do PSN ID, acompanhando a rodada em segundo plano: quando ela termina (aberta aqui ou
 * pelo job), avisa e recarrega o que pode ter mudado.
 */
export function usePsnStatus() {
  const queryClient = useQueryClient();
  const query = useQuery(psnStatusQuery());
  const run = query.data?.run ?? null;
  const wasRunning = useRef(false);
  useEffect(() => {
    if (run?.status === "running") {
      wasRunning.current = true;
      return;
    }
    if (!wasRunning.current || !run) return;
    wasRunning.current = false;
    if (run.status === "failed") {
      toast.error(run.error ?? tNs("misc", "psn.syncFailed"));
      return;
    }
    if (run.result) {
      const { title, description } = psnSyncMessage(run.result);
      toast.success(title, { description });
    }
    for (const queryKey of [libraryKeys.all, achievementKeys.all, sessionKeys.all, statsKeys.all]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [run, queryClient]);
  return query;
}

export function useLinkPsn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LinkPsnInput) => unwrap(api.psn.profile.$put({ json: input })),
    onSuccess: (status: PsnStatus) => {
      queryClient.setQueryData(psnKeys.status, status);
      if (status.profile) toast.success(`PlayStation conectada: ${status.profile.onlineId}`);
    },
    onError,
  });
}

export function useUnlinkPsn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.psn.profile.$delete()),
    onSuccess: (status: PsnStatus) => {
      queryClient.setQueryData(psnKeys.status, status);
      toast.success("PlayStation desconectada");
    },
    onError,
  });
}

/** Começa a rodada no servidor; o status acompanha até acabar. */
export function useSyncPsn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.psn.sync.$post()),
    onSuccess: (status: PsnStatus) => queryClient.setQueryData(psnKeys.status, status),
    onError,
  });
}

export const psnImportPreviewQuery = () =>
  queryOptions({
    queryKey: psnKeys.importPreview,
    queryFn: () => unwrap(api.psn.import.$get()),
    // A conta e a biblioteca mudam por fora: sempre de novo ao abrir.
    staleTime: 0,
    gcTime: 60_000,
  });

/** Importa; os troféus vêm na rodada que o servidor começa em seguida. */
export function useImportPsnGames() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PsnImportInput) => unwrap(api.psn.import.$post({ json: input })),
    onSuccess: (result) => {
      queryClient.setQueryData(psnKeys.status, result.status);
      const n = result.added.length;
      const reasons = [...new Set(result.skipped.map((s) => s.reason.toLowerCase()))];
      toast.success(
        n === 0 ? tNs("misc", "psn.importNone") : tNs("misc", "psn.importCount", { count: n }),
        {
          description: [
            n > 0 && tNs("misc", "psn.trophiesComing"),
            result.skipped.length > 0 &&
              tNs("misc", "psn.skipped", {
                count: result.skipped.length,
                reasons: reasons.join("; "),
              }),
          ]
            .filter(Boolean)
            .join(" · "),
        },
      );
    },
    onError,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: psnKeys.importPreview }),
        queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
        queryClient.invalidateQueries({ queryKey: statsKeys.all }),
      ]),
  });
}

// ---------------------------------------------------------------------------
// Admin: a credencial do servidor

export const psnCredentialQuery = () =>
  queryOptions({
    queryKey: psnKeys.credential,
    queryFn: () => unwrap(api.admin.psn.$get()),
  });

export function useSetPsnCredential() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SetPsnCredentialInput) => unwrap(api.admin.psn.$put({ json: input })),
    onSuccess: (status: PsnCredentialStatus) => {
      queryClient.setQueryData(psnKeys.credential, status);
      toast.success("PlayStation ligada no servidor");
      // O que depende da credencial (fontes de troféus, o cartão de cada um) recarrega.
      return queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "admin" });
    },
    onError,
  });
}

export function useDeletePsnCredential() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(api.admin.psn.$delete()),
    onSuccess: () => {
      toast.success("PlayStation desligada no servidor");
      return queryClient.invalidateQueries();
    },
    onError,
  });
}
