import { createFileRoute } from "@tanstack/react-router";
import { shopQuery } from "@/features/shop/queries";
import { themesQuery } from "@/features/theme/queries";

export const Route = createFileRoute("/(shop)/shop")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(shopQuery()),
      context.queryClient.ensureQueryData(themesQuery()),
    ]),
});
