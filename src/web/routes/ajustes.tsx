import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { settingsCategories } from "@/features/settings/settings-categories";
import { settingsQuery } from "@/features/settings/queries";

const searchSchema = z.object({
  secao: z.enum(settingsCategories).optional().catch(undefined),
});

export const Route = createFileRoute("/ajustes")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery()),
});
