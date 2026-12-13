import { useTranslation } from "react-i18next";
import { type ProfileRow, type ProfileSort, sortProfileRows } from "@shared/profile";
import { GameCover } from "@/components/game-cover";
import { Card } from "@/components/ui/card";
import {
  emptyFavoriteText,
  type FavoriteSectionInfo,
  rowDetail,
  rowHeadline,
} from "./favorite-sections";

/** Quantos vêm depois do favorito, em lista. */
const RUNNERS_UP = 3;

interface FavoriteCardProps {
  info: FavoriteSectionInfo;
  rows: readonly ProfileRow[];
  sort: ProfileSort;
  person?: string;
}

/** O favorito de uma categoria em destaque (com capas) e os seguintes em lista, sem barras. */
export function FavoriteCard({ info, rows: allRows, sort, person }: FavoriteCardProps) {
  const { t } = useTranslation("library");
  const [first, ...rest] = sortProfileRows(allRows, sort);
  const label = info.label ?? ((name: string) => name);

  return (
    <Card className="h-full gap-3">
      <h2 className="display-xs text-muted-foreground">{t(info.titleKey)}</h2>
      {!first ? (
        <p className="text-sm text-muted-foreground">{emptyFavoriteText(sort, t, person)}</p>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <Covers row={first} mode={info.covers} />
            <div className="min-w-0">
              <p className="display-sm break-words">{label(first.name)}</p>
              <p className="text-sm">
                <span className="text-primary">{rowHeadline(first, sort, t)}</span>
                <span className="text-muted-foreground"> · {rowDetail(first, sort, t)}</span>
              </p>
            </div>
          </div>
          {rest.length > 0 && (
            <ol start={2} className="space-y-1 text-sm">
              {rest.slice(0, RUNNERS_UP).map((row, index) => (
                <li key={row.key} className="flex items-baseline gap-2">
                  <span className="w-4 shrink-0 text-muted-foreground tabular-nums">
                    {index + 2}
                  </span>
                  <span className="min-w-0 flex-1 truncate" title={label(row.name)}>
                    {label(row.name)}
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {rowHeadline(row, sort, t)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Card>
  );
}

function Covers({ row, mode }: { row: ProfileRow; mode: FavoriteSectionInfo["covers"] }) {
  if (mode === "none") return null;
  const games = mode === "one" ? row.topGames.slice(0, 1) : row.topGames.slice(0, 3);
  return (
    <div className="flex shrink-0 -space-x-4" title={row.topGames.map((g) => g.name).join(", ")}>
      {games.map((game) => (
        <GameCover
          key={game.gameId}
          name={game.name}
          imageId={game.coverImageId}
          size="thumb"
          className="w-12 shrink-0"
        />
      ))}
    </div>
  );
}
