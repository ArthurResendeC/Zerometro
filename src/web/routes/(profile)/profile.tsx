import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { sortParamSchema } from "@/features/gamer-profile/profile-sort";
import { profileQuery } from "@/features/stats/queries";

const searchSchema = z.object({
  by: sortParamSchema.optional().catch(undefined),
});

export const Route = createFileRoute("/(profile)/profile")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery()),
});
