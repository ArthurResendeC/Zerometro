import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { profileQuery } from "@/features/stats/queries";

const searchSchema = z.object({
  por: z.enum(["horas", "zerados", "nota"]).optional().catch(undefined),
});

export const Route = createFileRoute("/(perfil)/perfil")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()),
});
