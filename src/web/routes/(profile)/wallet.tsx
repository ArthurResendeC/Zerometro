import { createFileRoute } from "@tanstack/react-router";
import { walletQuery } from "@/features/wallet/queries";

export const Route = createFileRoute("/(profile)/wallet")({
  loader: ({ context }) => context.queryClient.ensureQueryData(walletQuery()),
});
