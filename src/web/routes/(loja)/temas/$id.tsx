import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "@/components/icons";
import { themeEditorQuery } from "@/features/theme-editor/queries";
import { ThemeEditor } from "@/features/theme-editor/theme-editor";
import { sessionQuery, themesQuery } from "@/lib/queries";

// Editar um tema: o criador, os dele (rascunho muda; publicado só vira variante); o admin,
// qualquer um, inclusive os oficiais (vale para todo mundo que tem).

export const Route = createFileRoute("/(loja)/temas/$id")({
  loader: async ({ context, params }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery());
    await context.queryClient.ensureQueryData(
      themeEditorQuery(params.id, session?.role === "admin"),
    );
  },
  component: EditThemePage,
  errorComponent: ({ error }) => (
    <div className="max-w-2xl space-y-3">
      <h1 className="display-lg">Tema</h1>
      <p className="text-muted-foreground">
        {error instanceof Error ? error.message : "Não deu para abrir o tema."}
      </p>
      <Link to="/loja" className="underline">
        Voltar à loja
      </Link>
    </div>
  ),
});

function EditThemePage() {
  const { id } = Route.useParams();
  const { data: session } = useSuspenseQuery(sessionQuery());
  const admin = session?.role === "admin";
  const { data: editor } = useSuspenseQuery(themeEditorQuery(id, admin));
  const { data: catalog } = useQuery(themesQuery());
  const { theme } = editor;
  const baseName = catalog?.find((t) => t.id === theme.baseId)?.name ?? theme.baseId;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link
          to={admin && !theme.mine ? "/ajustes" : "/loja"}
          search={admin && !theme.mine ? { secao: "admin" } : undefined}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground"
        >
          <ArrowLeftIcon /> {admin && !theme.mine ? "Ajustes" : "Loja"}
        </Link>
        <h1 className="mt-2 display-lg">{theme.name}</h1>
        <p className="mt-2 text-muted-foreground">
          {theme.kind === "official"
            ? "Tema oficial: as mudanças valem para todo mundo, sem deploy."
            : theme.creator
              ? `Por @${theme.creator.handle} · base ${baseName}`
              : `Tema da casa · base ${baseName}`}
        </p>
      </div>
      <ThemeEditor key={id} editor={editor} mode="edit" admin={admin} />
    </div>
  );
}
