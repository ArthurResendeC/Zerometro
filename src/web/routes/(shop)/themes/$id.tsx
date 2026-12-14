import { createFileRoute, Link } from "@tanstack/react-router";
import { themeEditorQuery } from "@/features/theme-editor/queries";
import { sessionQuery } from "@/lib/auth";
import { tNs } from "@/lib/i18n";

export const Route = createFileRoute("/(shop)/themes/$id")({
  loader: async ({ context, params }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery());
    await context.queryClient.ensureQueryData(
      themeEditorQuery(params.id, session?.role === "admin"),
    );
  },
  errorComponent: ({ error }) => (
    <div className="max-w-2xl space-y-3">
      <h1 className="display-lg">Tema</h1>
      <p className="text-muted-foreground">
        {error instanceof Error ? error.message : tNs("misc", "theme.openFailed")}
      </p>
      <Link to="/shop" className="underline">
        Voltar à loja
      </Link>
    </div>
  ),
});
