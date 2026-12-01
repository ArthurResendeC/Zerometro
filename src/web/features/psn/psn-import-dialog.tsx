import { useQuery } from "@tanstack/react-query";
import type { PsnImportPreview } from "@shared/psn";
import { ImportGamesDialog, type ImportPreviewView } from "@/features/accounts/import-games-dialog";
import { formatDate, formatMinutes } from "@/lib/format";
import { psnImportPreviewQuery, useImportPsnGames } from "./queries";

/** A prévia da PSN no formato comum do diálogo. */
function toView(preview: PsnImportPreview): ImportPreviewView {
  return {
    candidates: preview.candidates.map((c) => ({
      id: c.conceptId,
      name: c.name,
      altName: c.psnName && `Na PSN: ${c.psnName}`,
      coverImageId: c.coverImageId,
      releaseYear: c.releaseYear,
      minutes: c.minutes,
      details: [
        c.minutes > 0 ? `${formatMinutes(c.minutes)} no ${c.platform ?? "PlayStation"}` : null,
        `jogou em ${formatDate(c.lastPlayedAt.slice(0, 10))}`,
        c.trophyProgress !== null && `${c.trophyProgress}% dos troféus`,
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
      description="Os jogos do PS4 e do PS5 da sua conta que ainda não estão aqui. Eles entram com o tempo da PlayStation, e os troféus vêm em seguida."
      loadingText="Lendo a sua conta da PlayStation e buscando no IGDB…"
      unmatchedHint="O IGDB não achou esses pelo nome nem pela PlayStation Store. Se algum for jogo, adicione pela busca."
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
