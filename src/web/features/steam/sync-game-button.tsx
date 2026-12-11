import { useQuery } from "@tanstack/react-query";
import type { LibraryItem } from "@shared/library";
import { RefreshIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { steamProfileQuery, useSyncSteamGame } from "@/features/steam/queries";
import { cn } from "@/lib/utils";

/**
 * Sincronizar o jogo com a Steam num ícone só, para cabeçalhos onde o botão por extenso pesaria
 * (ex.: a subtela de sessões). Some sem perfil da Steam conectado; desligado se o jogo não está
 * na Steam (pelo IGDB).
 */
export function SteamSyncIconButton({ item }: { item: LibraryItem }) {
  const { data } = useQuery(steamProfileQuery());
  const sync = useSyncSteamGame(item.gameId);
  if (!data?.enabled || !data.profile) return null;

  const notOnSteam = item.onSteam === false;
  const label = notOnSteam
    ? "Esse jogo não está na Steam"
    : sync.isPending
      ? "Sincronizando com a Steam…"
      : "Sincronizar com a Steam";

  return (
    <Button
      size="icon"
      variant="ghost"
      className="size-9 text-muted-foreground hover:text-foreground"
      aria-label={label}
      title={label}
      aria-busy={sync.isPending}
      disabled={sync.isPending || notOnSteam}
      onClick={() => sync.mutate()}
    >
      <RefreshIcon className={cn(sync.isPending && "motion-safe:animate-spin")} />
    </Button>
  );
}
