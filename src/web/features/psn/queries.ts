import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { PsnCredentialStatus, SetPsnCredentialInput } from "@shared/psn";
import { api, unwrap } from "@/lib/api";

// A PlayStation: a credencial do servidor (/api/admin/psn, só o admin).

export const psnKeys = {
  all: ["psn"] as const,
  credential: ["admin", "psn"] as const,
};

const onError = (error: Error) => toast.error(error.message);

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
