import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { libraryItemQuery } from "@/features/library/queries";
import { tNs } from "@/lib/i18n";

// Endereço antigo da página do jogo (pelo id interno da biblioteca). A página agora é aberta
// pelo id do IGDB em /game/$igdbId; este só redireciona links e favoritos antigos.

export const Route = createFileRoute("/games/$gameId")({
  params: {
    parse: (raw) => ({ gameId: z.coerce.number().int().positive().parse(raw.gameId) }),
    stringify: ({ gameId }) => ({ gameId: String(gameId) }),
  },
  loader: async ({ context, params }) => {
    const item = await context.queryClient.ensureQueryData(libraryItemQuery(params.gameId));
    throw redirect({ to: "/game/$igdbId", params: { igdbId: item.igdbId }, replace: true });
  },
  errorComponent: ({ error }) => (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        {error instanceof ApiError && error.status === 404
          ? tNs("misc", "game.notInLibrary")
          : tNs("misc", "game.loadFailed")}
      </p>
      <Button asChild variant="outline">
        <Link to="/library">{tNs("misc", "game.backToLibrary")}</Link>
      </Button>
    </div>
  ),
});
