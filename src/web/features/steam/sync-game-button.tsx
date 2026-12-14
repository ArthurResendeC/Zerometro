import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation("importGames");
  const { data } = useQuery(steamProfileQuery());
  const sync = useSyncSteamGame(item.gameId);
  if (!data?.enabled || !data.profile) return null;

  const notOnSteam = item.onSteam === false;
  const label = notOnSteam
    ? t("sync.notOnSteam")
    : sync.isPending
      ? t("sync.syncing")
      : t("sync.label");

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
