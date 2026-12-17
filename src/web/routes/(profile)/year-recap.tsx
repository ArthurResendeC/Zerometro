import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { yearRecapQuery } from "@/features/year-recap/queries";

const searchSchema = z.object({
  /** Sem ano, o mais recente aberto (o atual a partir de dezembro). */
  year: z.coerce.number().int().min(1970).max(2100).optional().catch(undefined),
});

export const Route = createFileRoute("/(profile)/year-recap")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ year: search.year }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(yearRecapQuery(deps.year)),
});
