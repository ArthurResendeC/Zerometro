import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { THEME_ID_PATTERN } from "@shared/themes";
import { themeTemplateQuery } from "@/features/theme-editor/queries";
import { themesQuery } from "@/features/theme/queries";
import { sessionQuery } from "@/lib/auth";

const searchSchema = z.object({
  base: z.string().regex(THEME_ID_PATTERN).catch("cartucho").default("cartucho"),
  house: z.coerce.boolean().optional().catch(undefined),
});

export const Route = createFileRoute("/(shop)/themes/new")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ base: search.base }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(sessionQuery()),
      context.queryClient.ensureQueryData(themesQuery()),
      context.queryClient.ensureQueryData(themeTemplateQuery(deps.base)),
    ]),
});
