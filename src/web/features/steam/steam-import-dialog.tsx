import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SteamImportPreview } from "@shared/steam";
import { ImportGamesDialog, type ImportPreviewView } from "@/features/accounts/import-games-dialog";
import { tNs } from "@/lib/i18n";
import { formatDate, formatMinutes } from "@/lib/format";
import {
  type SteamImportProgress,
  steamImportPreviewQuery,
  useImportSteamGames,
} from "@/features/steam/queries";

const importT = (key: string, options?: Record<string, string | number>) =>
  tNs("importGames", key, options);

/** A prévia da Steam no formato comum do diálogo. */
function toView(preview: SteamImportPreview): ImportPreviewView {
  return {
    candidates: preview.candidates.map((c) => ({
      id: c.appId,
      name: c.name,
      altName: c.steamName && importT("row.altName", { store: "Steam", name: c.steamName }),
      coverImageId: c.coverImageId,
      releaseYear: c.releaseYear,
      minutes: c.minutes,
      details: [
        c.minutes > 0
          ? importT("row.steamTime", { time: formatMinutes(c.minutes) })
          : !preview.hidesPlaytime && importT("row.neverPlayed"),
        c.lastPlayedAt
          ? importT("row.playedOn", { date: formatDate(c.lastPlayedAt.slice(0, 10)) })
          : c.recentMinutes > 0 && importT("row.recentTwoWeeks"),
      ],
      suggestedStatus: c.suggestedStatus,
      ignored: c.ignored,
    })),
    unmatched: preview.unmatched.map((u) => ({
      id: u.appId,
      name: u.name ?? `App ${u.appId}`,
      minutes: u.minutes,
    })),
    inLibrary: preview.inLibrary,
    hidesPlaytime: preview.hidesPlaytime,
  };
}

/**
 * "Importar da Steam": os jogos da conta que ainda não estão na biblioteca. Depois de importar,
 * as conquistas e as horas vêm em lotes, com a barra de progresso.
 */
export function SteamImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation("importGames");
  const importGames = useImportSteamGames();
  const [progress, setProgress] = useState<SteamImportProgress | null>(null);
  const preview = useQuery({
    ...steamImportPreviewQuery(),
    select: toView,
    enabled: open,
    // Sem recarregar enquanto a pessoa escolhe.
    refetchOnWindowFocus: false,
  });

  return (
    <ImportGamesDialog
      open={open}
      onOpenChange={onOpenChange}
      source="Steam"
      description={t("steam.description")}
      loadingText={t("steam.loading")}
      hidesPlaytimeHint={t("steam.hidesPlaytime")}
      unmatchedHint={t("steam.unmatched")}
      preview={preview}
      busy={importGames.isPending}
      progress={
        progress && {
          text: t("progress.text", { done: progress.done, total: progress.total }),
          value: progress.total > 0 ? (progress.done / progress.total) * 100 : 0,
        }
      }
      onSubmit={({ games, ignore }) => {
        setProgress(null);
        importGames.mutate(
          {
            input: { games: games.map((g) => ({ appId: g.id, status: g.status })), ignore },
            onProgress: setProgress,
          },
          { onSuccess: () => onOpenChange(false) },
        );
      }}
    />
  );
}
