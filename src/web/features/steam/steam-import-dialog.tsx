import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { SteamImportPreview } from "@shared/steam";
import { ImportGamesDialog, type ImportPreviewView } from "@/features/accounts/import-games-dialog";
import { formatDate, formatMinutes } from "@/lib/format";
import {
  type SteamImportProgress,
  steamImportPreviewQuery,
  useImportSteamGames,
} from "@/features/steam/queries";

/** A prévia da Steam no formato comum do diálogo. */
function toView(preview: SteamImportPreview): ImportPreviewView {
  return {
    candidates: preview.candidates.map((c) => ({
      id: c.appId,
      name: c.name,
      altName: c.steamName && `Na Steam: ${c.steamName}`,
      coverImageId: c.coverImageId,
      releaseYear: c.releaseYear,
      minutes: c.minutes,
      details: [
        c.minutes > 0
          ? `${formatMinutes(c.minutes)} na Steam`
          : !preview.hidesPlaytime && "Nunca jogado",
        c.lastPlayedAt
          ? `jogou em ${formatDate(c.lastPlayedAt.slice(0, 10))}`
          : c.recentMinutes > 0 && "jogou nas últimas 2 semanas",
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
      description="Os jogos da sua conta que ainda não estão aqui. Eles entram com o tempo da Steam, e as conquistas vêm junto."
      loadingText="Lendo a sua conta Steam e buscando no IGDB…"
      hidesPlaytimeHint='A sua Steam esconde o tempo de jogo, então nada veio marcado. Marque os que quiser, ou em Privacidade desmarque "Sempre manter meu tempo total de jogo privado".'
      unmatchedHint="Costumam ser ferramentas, trilhas sonoras ou testes. Se algum for jogo, adicione pela busca."
      preview={preview}
      busy={importGames.isPending}
      progress={
        progress && {
          text: `Buscando conquistas e horas: ${progress.done} de ${progress.total}`,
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
