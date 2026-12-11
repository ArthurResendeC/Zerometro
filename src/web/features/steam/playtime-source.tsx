import { useQuery } from "@tanstack/react-query";
import { type AccountSource, accountSourceLabels, type PlaytimeSource } from "@shared/domain";
import { type LibraryItem, syncedPlaytime } from "@shared/library";
import { DownloadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { formatMinutes } from "@/lib/format";
import { useUpdateLibraryEntry } from "@/features/library/queries";
import { steamProfileQuery, useSyncSteamGame } from "@/features/steam/queries";
import { cn } from "@/lib/utils";

/** "Steam", "PlayStation" ou "Steam + PlayStation": as contas que o jogo tem (ou a Steam). */
function accountsLabel(item: LibraryItem): string {
  const names = item.accounts.map((a) => accountSourceLabels[a.source]);
  return names.length > 0 ? names.join(" + ") : accountSourceLabels.steam;
}

/** "19/11" no fuso do aparelho. */
const shortDay = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/**
 * De onde vem o tempo jogado do jogo: as sessões daqui (com o tempo antes do Zerômetro) ou as
 * contas ligadas (Steam, PlayStation). Só aparece com a Steam conectada ou se o jogo já tem tempo
 * de alguma conta. Jogo que não está na Steam (pelo IGDB) e sem outra conta: sem a opção das
 * contas e com o botão de sincronizar desligado.
 */
export function PlaytimeSourceControl({ item }: { item: LibraryItem }) {
  const { data } = useQuery(steamProfileQuery());
  const sync = useSyncSteamGame(item.gameId);
  const update = useUpdateLibraryEntry(item.gameId);
  const steamProfile = Boolean(data?.enabled && data.profile);
  if (!steamProfile && item.accounts.length === 0) return null;

  const busy = sync.isPending || update.isPending;
  const counted = item.accounts.some((a) => a.beforeMinutes !== null || a.syncedAt !== null);
  // null (ainda não conferido no IGDB) conta como talvez: a sincronização confere.
  const notOnSteam = item.onSteam === false;
  const sources: PlaytimeSource[] =
    notOnSteam && !counted && item.playtimeSource !== "accounts"
      ? ["sessions"]
      : ["sessions", "accounts"];
  const labels: Record<PlaytimeSource, string> = {
    sessions: "Sessões",
    accounts: accountsLabel(item),
  };

  async function choose(source: PlaytimeSource) {
    if (source === item.playtimeSource) return;
    if (source === "accounts" && !counted) {
      // Ainda sem tempo da Steam: sincroniza antes (e desiste se o jogo não está na conta).
      try {
        const { sync: result } = await sync.mutateAsync();
        if (!result.owned) return;
      } catch {
        return; // o erro já virou toast
      }
    }
    update.mutate({ playtimeSource: source });
  }

  return (
    <div className="space-y-2 border-t-(length:--rule) border-border pt-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="display-xs text-muted-foreground">Tempo jogado vem de</span>
        <fieldset className="inline-flex bg-background pixel-frame-thin" disabled={busy}>
          <legend className="sr-only">Tempo jogado vem de</legend>
          {sources.map((source) => (
            <button
              key={source}
              type="button"
              aria-pressed={item.playtimeSource === source}
              onClick={() => void choose(source)}
              className={cn(
                "h-8 cursor-pointer px-3 display-xs disabled:cursor-wait",
                item.playtimeSource === source
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {labels[source]}
            </button>
          ))}
        </fieldset>
        {steamProfile && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => sync.mutate()}
            disabled={busy || notOnSteam}
            title={notOnSteam ? "Esse jogo não está na Steam" : undefined}
          >
            <DownloadIcon /> {sync.isPending ? "Sincronizando…" : "Sincronizar com a Steam"}
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{explain(item)}</p>
    </div>
  );
}

/** "Steam 40h (29/11) · PlayStation 120h (30/11)": o total de cada conta sincronizada. */
function accountTotals(item: LibraryItem): string[] {
  return item.accounts.flatMap(({ source }: { source: AccountSource }) => {
    const synced = syncedPlaytime(item, source);
    return synced
      ? [
          `${accountSourceLabels[source]} ${formatMinutes(synced.minutes)} (${shortDay(synced.syncedAt)})`,
        ]
      : [];
  });
}

function explain(item: LibraryItem): string {
  const totals = accountTotals(item);
  const inAccounts = item.accounts.reduce(
    (sum, a) => sum + (syncedPlaytime(item, a.source)?.minutes ?? 0),
    0,
  );
  if (item.playtimeSource === "accounts" && item.accounts.some((a) => a.beforeMinutes !== null)) {
    const outside = Math.max(0, item.minutesPlayed - inAccounts);
    return (
      `Pelo total das contas${totals.length > 0 ? ` (${totals.join(" · ")})` : ""}` +
      `${outside > 0 ? `, mais ${formatMinutes(outside)} fora delas` : ""}. ` +
      "O que você jogar nas contas daqui em diante vira sessão e conta na ofensiva e nas " +
      "estatísticas, descontado o que o timer registrar na mesma plataforma."
    );
  }
  const manual =
    item.priorMinutes > 0
      ? "Pelas sessões daqui, somadas ao tempo de antes do Zerômetro."
      : "Pelas sessões registradas aqui.";
  if (totals.length === 0) {
    return item.onSteam === false
      ? `${manual} Esse jogo não está na Steam (pelo IGDB).`
      : `${manual} Sincronize para ver o tempo na Steam.`;
  }
  return `${manual} Nas contas: ${totals.join(" · ")}.`;
}
