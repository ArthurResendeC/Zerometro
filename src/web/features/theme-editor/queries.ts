import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ThemeEditor } from "@shared/theme-data";
import type { CreateThemeInput, OfficialThemePatch, UpdateThemeInput } from "@shared/theme-schema";
import { api, unwrap } from "@/lib/api";
import { itemsQuery } from "@/features/settings/queries";
import { shopQuery } from "@/features/shop/queries";
import { themeKeys } from "@/features/theme/queries";
import { walletQuery } from "@/features/wallet/queries";

// Editor de temas: o modelo de um tema novo (cores da base), o editor de um tema existente (do
// criador ou, para o admin, qualquer um) e as ações do ciclo de vida.

const onError = (error: Error) => toast.error(error.message);

const themeEditorKeys = {
  all: ["theme-editor"] as const,
  editor: (id: string, admin: boolean) => ["theme-editor", id, admin] as const,
  template: (baseId: string) => ["theme-editor", "template", baseId] as const,
  adminList: ["theme-editor", "admin-list"] as const,
};

/** O editor de um tema: o admin abre qualquer um (inclusive os oficiais); o criador, os dele. */
export const themeEditorQuery = (id: string, admin: boolean) =>
  queryOptions({
    queryKey: themeEditorKeys.editor(id, admin),
    queryFn: () =>
      admin
        ? unwrap(api.admin.themes[":id"].$get({ param: { id } }))
        : unwrap(api.themes[":id"].editor.$get({ param: { id } })),
  });

/** As cores de um oficial, para começar um tema novo a partir dele. */
export const themeTemplateQuery = (baseId: string) =>
  queryOptions({
    queryKey: themeEditorKeys.template(baseId),
    queryFn: () => unwrap(api.themes[":id"].template.$get({ param: { id: baseId } })),
  });

/** Todos os temas, de qualquer status (só o admin). */
export const adminThemesQuery = () =>
  queryOptions({
    queryKey: themeEditorKeys.adminList,
    queryFn: async () => (await unwrap(api.admin.themes.$get())).themes,
  });

/** Depois de mudar um tema: o editor, o catálogo, a loja (e a carteira, se custou moedas). */
function useRefresh() {
  const queryClient = useQueryClient();
  return (editor: ThemeEditor | null, { paid = false } = {}) => {
    if (editor) {
      for (const admin of [true, false]) {
        queryClient.setQueryData(themeEditorKeys.editor(editor.theme.id, admin), (old) =>
          old ? editor : undefined,
        );
      }
    }
    void queryClient.invalidateQueries({ queryKey: themeKeys.all });
    void queryClient.invalidateQueries({ queryKey: shopQuery().queryKey });
    void queryClient.invalidateQueries({ queryKey: itemsQuery().queryKey });
    void queryClient.invalidateQueries({ queryKey: themeEditorKeys.adminList });
    if (paid) void queryClient.invalidateQueries({ queryKey: walletQuery().queryKey });
  };
}

/** Cria um tema: o perfil paga a taxa; o admin pode criar um da casa (`house`, sem taxa). */
export function useCreateTheme() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ house, ...input }: CreateThemeInput & { house: boolean }) =>
      house
        ? unwrap(api.admin.themes.$post({ json: input }))
        : unwrap(api.themes.$post({ json: input })),
    onSuccess: (editor, { house }) => refresh(editor, { paid: !house }),
    onError,
  });
}

type Patch =
  | { official: true; patch: OfficialThemePatch }
  | { official: false; patch: UpdateThemeInput };

/** Salva: o admin pelo endpoint dele (vale para quem já tem); o criador, só o rascunho. */
export function useSaveTheme(id: string, admin: boolean) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ patch }: Patch) =>
      admin
        ? unwrap(api.admin.themes[":id"].$patch({ param: { id }, json: patch }))
        : unwrap(api.themes[":id"].$patch({ param: { id }, json: patch })),
    onSuccess: (editor) => {
      refresh(editor);
      toast.success("Tema salvo");
    },
    onError,
  });
}

type Action = "publish" | "unpublish" | "variant" | "reset" | "hide" | "unhide";

const actionMessages: Record<Action, string> = {
  publish: "Tema à venda na loja",
  unpublish: "Tema fora da loja (quem comprou continua com ele)",
  variant: "Variante criada em rascunho",
  reset: "Tema de volta ao padrão do repo",
  hide: "Tema oculto da loja",
  unhide: "Tema visível de novo (despublicado)",
};

/** As ações do ciclo de vida de um tema. */
export function useThemeAction(id: string, admin: boolean) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (action: Action): Promise<ThemeEditor> => {
      const param = { param: { id } };
      if (admin) {
        if (action === "variant") throw new Error("Variante é do criador");
        return unwrap(api.admin.themes[":id"][action].$post(param));
      }
      if (action === "reset" || action === "hide" || action === "unhide") {
        throw new Error("Só o admin");
      }
      return unwrap(api.themes[":id"][action].$post(param));
    },
    onSuccess: (editor, action) => {
      refresh(editor, { paid: action === "variant" });
      toast.success(actionMessages[action]);
    },
    onError,
  });
}

/** Exclui um rascunho (a taxa não volta). */
export function useDeleteDraft(id: string, admin: boolean) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: () =>
      admin
        ? unwrap(api.admin.themes[":id"].$delete({ param: { id } }))
        : unwrap(api.themes[":id"].$delete({ param: { id } })),
    onSuccess: () => {
      refresh(null);
      toast.success("Rascunho excluído");
    },
    onError,
  });
}
