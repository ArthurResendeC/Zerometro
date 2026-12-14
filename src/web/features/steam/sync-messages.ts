import type {
  SteamAutoSync,
  SteamGameSync,
  SteamImportResult,
  SteamLibrarySync,
} from "@shared/steam";
import { tNs } from "@/lib/i18n";
import { formatMinutes } from "@/lib/format";

// Textos do resultado de uma sincronização com a Steam (toast), no idioma atual do site.

const t = (key: string, options?: Record<string, string | number>) => tNs("steam", key, options);

const unlocksText = (n: number) =>
  n === 0 ? t("msg.unlocks.none") : t("msg.unlocks", { count: n });

/** O jogado na Steam desde a última sincronização que virou sessão (entra na ofensiva). */
const sessionText = (minutes: number) =>
  minutes > 0 && t("msg.sessions", { time: formatMinutes(minutes) });

export function gameSyncMessage(sync: SteamGameSync): { title: string; description?: string } {
  if (sync.appId === null) return { title: t("msg.notOnSteam") };
  if (!sync.owned && sync.newUnlocks === 0) {
    return {
      title: t("msg.notInAccount"),
      description: t("msg.notInAccountHint"),
    };
  }
  const parts: (string | false)[] = [unlocksText(sync.newUnlocks)];
  if (sync.steamMinutes !== null)
    parts.push(t("msg.steamTime", { time: formatMinutes(sync.steamMinutes) }));
  if (sync.sessionMinutes > 0) parts.push(sessionText(sync.sessionMinutes));
  return {
    title: t("msg.synced"),
    description: [
      parts.filter(Boolean).join(" · "),
      sync.linkedSet && t("msg.linkedSet"),
      // A Steam devolve 0 para tudo quando o perfil esconde o tempo de jogo.
      sync.steamMinutes === 0 && t("msg.hiddenTime"),
    ]
      .filter(Boolean)
      .join(". "),
  };
}

export function librarySyncMessage(sync: SteamLibrarySync): {
  title: string;
  description?: string;
} {
  const owned = sync.games.filter((g) => g.owned);
  const failed = sync.games.filter((g) => g.error);
  const title =
    owned.length === 0 ? t("msg.libraryNone") : t("msg.libraryCount", { count: owned.length });
  const description = [
    owned.length > 0 && unlocksText(sync.newUnlocks),
    sessionText(sync.games.reduce((sum, g) => sum + g.sessionMinutes, 0)),
    failed.length > 0 &&
      t("msg.failed", { count: failed.length, names: failed.map((g) => g.name).join(", ") }),
  ]
    .filter(Boolean)
    .join(" · ");
  return description ? { title, description } : { title };
}

const MAX_GAMES_IN_TOAST = 3;

/** Automática: só vale avisar quando chegou conquista nova (horas mudam em silêncio). */
export function autoSyncMessage(
  sync: SteamAutoSync,
): { title: string; description: string } | null {
  const games = sync.games
    .filter((g) => g.newUnlocks > 0)
    .toSorted((a, b) => b.newUnlocks - a.newUnlocks);
  if (games.length === 0) return null;
  const shown = games
    .slice(0, MAX_GAMES_IN_TOAST)
    .map((g) => t("msg.autoGame", { name: g.name, count: g.newUnlocks }));
  const rest = games.length - shown.length;
  return {
    title: t("msg.auto", { unlocks: unlocksText(sync.newUnlocks) }),
    description: shown.join(", ") + (rest > 0 ? t("msg.autoMore", { count: rest }) : ""),
  };
}

export function importMessage(
  result: SteamImportResult & { newUnlocks: number; interrupted: boolean },
): { title: string; description?: string } {
  const n = result.added.length;
  const title = n === 0 ? t("msg.importNone") : t("msg.importCount", { count: n });
  const description = [
    n > 0 && !result.interrupted && unlocksText(result.newUnlocks),
    result.interrupted && t("msg.importInterrupted"),
    result.skipped.length > 0 &&
      t("msg.importSkipped", {
        count: result.skipped.length,
        reasons: [...new Set(result.skipped.map((s) => s.reason.toLowerCase()))].join("; "),
      }),
  ]
    .filter(Boolean)
    .join(" · ");
  return description ? { title, description } : { title };
}
