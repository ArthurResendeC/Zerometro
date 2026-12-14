import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { PsnImportPreview } from "@shared/psn";
import { ImportGamesDialog, type ImportPreviewView } from "@/features/accounts/import-games-dialog";
import { tNs } from "@/lib/i18n";
import { formatDate, formatMinutes } from "@/lib/format";
import { psnImportPreviewQuery, useImportPsnGames } from "./queries";

const importT = (key: string, options?: Record<string, string | number>) =>
  tNs("importGames", key, options);

/** A prévia da PSN no formato comum do diálogo. */
function toView(preview: PsnImportPreview): ImportPreviewView {
  return {
    candidates: preview.candidates.map((c) => ({
      id: c.conceptId,
      name: c.name,
      altName: c.psnName && importT("row.altName", { store: "PSN", name: c.psnName }),
      coverImageId: c.coverImageId,
      releaseYear: c.releaseYear,
      minutes: c.minutes,
      details: [
        c.minutes > 0
          ? importT("row.psnTime", {
              time: formatMinutes(c.minutes),
              platform: c.platform ?? importT("psn.platformFallback"),
            })
          : null,
        importT("row.playedOn", { date: formatDate(c.lastPlayedAt.slice(0, 10)) }),
        c.trophyProgress !== null && importT("row.trophies", { percent: c.trophyProgress }),
      ],
      suggestedStatus: c.suggestedStatus,
      ignored: c.ignored,
    })),
    unmatched: preview.unmatched.map((u) => ({
      id: u.conceptId,
      name: u.name,
      minutes: u.minutes,
    })),
    inLibrary: preview.inLibrary,
  };
}

/** "Importar da PlayStation": os jogos da conta que ainda não estão na biblioteca. */
export function PsnImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation("importGames");
  const importGames = useImportPsnGames();
  const preview = useQuery({
    ...psnImportPreviewQuery(),
    select: toView,
    enabled: open,
    refetchOnWindowFocus: false,
  });

  return (
    <ImportGamesDialog
      open={open}
      onOpenChange={onOpenChange}
      source="PlayStation"
      description={t("psn.description")}
      loadingText={t("psn.loading")}
      unmatchedHint={t("psn.unmatched")}
      preview={preview}
      busy={importGames.isPending}
      progress={null}
      onSubmit={({ games, ignore }) =>
        importGames.mutate(
          { games: games.map((g) => ({ conceptId: g.id, status: g.status })), ignore },
          { onSuccess: () => onOpenChange(false) },
        )
      }
    />
  );
}
