import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { completionTypeLabels, gameStatusLabels } from "@shared/domain";
import type { GroupMemberGame, GroupMemberProfile } from "@shared/group";
import { GameCover } from "@/components/game-cover";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDate, formatMinutes } from "@/lib/format";

/** Notas mostradas antes do "Ver todas". */
const RATINGS_SHOWN = 18;

export function SummaryTab({ profile }: { profile: GroupMemberProfile }) {
  const { totals } = profile;
  const tiles = totals && [
    { label: "Jogado", value: formatMinutes(totals.minutes) },
    { label: "Zerados", value: String(totals.finished) },
    { label: "100%", value: String(totals.fullCompletions) },
    { label: "Conquistas", value: String(totals.achievements) },
    { label: "Ofensiva", value: `${totals.streak} ${totals.streak === 1 ? "dia" : "dias"}` },
    { label: "Na biblioteca", value: String(totals.games) },
  ];

  return (
    <div className="space-y-6">
      {tiles && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {tiles.map((tile) => (
            <Card key={tile.label} className="gap-1">
              <p className="display-xs text-muted-foreground">{tile.label}</p>
              <p className="display-sm">{tile.value}</p>
            </Card>
          ))}
        </div>
      )}

      {profile.playing && (
        <section className="space-y-3">
          <h2 className="display-sm">Jogando</h2>
          {profile.playing.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nada em andamento.</p>
          ) : (
            <GameGrid
              games={profile.playing}
              keyOf={(g) => String(g.igdbId)}
              detail={(g) => formatMinutes(g.minutesPlayed)}
            />
          )}
        </section>
      )}

      {profile.recentlyFinished && (
        <section className="space-y-3">
          <h2 className="display-sm">Zerou por último</h2>
          {profile.recentlyFinished.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma conclusão ainda.</p>
          ) : (
            <GameGrid
              games={profile.recentlyFinished}
              keyOf={(g) => `${g.igdbId}-${g.type}-${g.completedOn}`}
              detail={(g) =>
                [
                  completionTypeLabels[g.type],
                  formatDate(g.completedOn),
                  g.rating !== null && `★ ${formatRating(g.rating)}`,
                ]
                  .filter(Boolean)
                  .join(" · ")
              }
            />
          )}
        </section>
      )}

      {profile.ratings && <RatingsSection ratings={profile.ratings} />}
    </div>
  );
}

const formatRating = (rating: number) =>
  rating.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** A nota de cada jogo, da maior para a menor. */
function RatingsSection({ ratings }: { ratings: GroupMemberGame[] }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? ratings : ratings.slice(0, RATINGS_SHOWN);
  return (
    <section className="space-y-3">
      <h2 className="display-sm">Notas</h2>
      {ratings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum jogo com nota ainda.</p>
      ) : (
        <>
          <GameGrid
            games={shown}
            keyOf={(g) => String(g.igdbId)}
            detail={(g) => `★ ${formatRating(g.rating!)} · ${gameStatusLabels[g.status]}`}
          />
          {ratings.length > RATINGS_SHOWN && (
            <Button variant="outline" size="sm" onClick={() => setShowAll((v) => !v)}>
              {showAll ? "Mostrar menos" : `Ver todas as ${ratings.length} notas`}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

function GameGrid<T extends GroupMemberGame>({
  games,
  detail,
  keyOf,
}: {
  games: T[];
  detail: (game: T) => string;
  /** Um jogo pode aparecer mais de uma vez (replays): a chave diz qual. */
  keyOf: (game: T) => string;
}) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {games.map((game) => (
        <li key={keyOf(game)}>
          <Link
            to="/jogo/$igdbId"
            params={{ igdbId: game.igdbId }}
            className="block space-y-1"
            title={`${game.name} (${gameStatusLabels[game.status]})`}
          >
            <GameCover name={game.name} imageId={game.coverImageId} />
            <p className="truncate text-sm">{game.name}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground">{detail(game)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
