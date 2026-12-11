import { createFileRoute } from "@tanstack/react-router";
import { walletQuery } from "@/lib/queries";

export const Route = createFileRoute("/(perfil)/carteira")({
  loader: ({ context }) => context.queryClient.ensureQueryData(walletQuery()),
});
