import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const searchSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
});

export const Route = createFileRoute("/(biblioteca)/adicionar")({
  validateSearch: searchSchema,
});
