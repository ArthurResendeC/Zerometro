import { createLazyFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "@/components/icons";
import { themeEditorQuery } from "@/features/theme-editor/queries";
import { ThemeEditor } from "@/features/theme-editor/theme-editor";
import { themesQuery } from "@/features/theme/queries";
import { sessionQuery } from "@/lib/auth";

export const Route = createLazyFileRoute("/(shop)/themes/$id")({ component: EditThemePage });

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
          to={admin && !theme.mine ? "/settings" : "/shop"}
          search={admin && !theme.mine ? { section: "admin" } : undefined}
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
