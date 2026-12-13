import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { settingsCategories } from "@/features/settings/settings-categories";
import { settingsQuery } from "@/features/settings/queries";

const searchSchema = z.object({
  section: z.enum(settingsCategories).optional().catch(undefined),
});

export const Route = createFileRoute("/settings")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery()),
});
