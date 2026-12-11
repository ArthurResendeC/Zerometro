import { createFileRoute } from "@tanstack/react-router";
import { shopQuery, themesQuery } from "@/lib/queries";

export const Route = createFileRoute("/(loja)/loja")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(shopQuery()),
      context.queryClient.ensureQueryData(themesQuery()),
    ]),
});
