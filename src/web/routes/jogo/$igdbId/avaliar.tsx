import { Link, createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { igdbIdSchema } from "@shared/igdb";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { completionsQuery } from "@/features/completions/queries";
import { libraryByIgdbQuery } from "@/features/library/queries";
import { ratingTemplateQuery } from "@/features/rating/queries";

const searchSchema = z.object({
  rapida: z.coerce.boolean().optional().catch(undefined),
});

export const Route = createFileRoute("/jogo/$igdbId/avaliar")({
  params: {
    parse: (raw) => ({ igdbId: igdbIdSchema.parse(raw.igdbId) }),
    stringify: ({ igdbId }) => ({ igdbId: String(igdbId) }),
  },
  validateSearch: searchSchema,
  loader: async ({ context, params }) => {
    const item = await context.queryClient.ensureQueryData(libraryByIgdbQuery(params.igdbId));
    if (item) {
      await Promise.all([
        context.queryClient.ensureQueryData(ratingTemplateQuery(item.gameId)),
        context.queryClient.ensureQueryData(completionsQuery(item.gameId)),
      ]);
    }
  },
  pendingComponent: () => <Skeleton className="h-96 w-full" />,
  errorComponent: () => (
    <div className="space-y-4">
      <p className="text-muted-foreground">Não foi possível abrir a avaliação.</p>
      <Button asChild variant="outline">
        <Link to="/biblioteca">Voltar para a biblioteca</Link>
      </Button>
    </div>
  ),
});
