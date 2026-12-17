import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import type { GroupMemberGame, GroupMemberProfile } from "@shared/group";
import { GameCover } from "@/components/game-cover";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { currentLocale } from "@/lib/i18n";
import { formatDate, formatMinutes } from "@/lib/format";
import { YearAwardsStrip } from "@/features/year-recap/year-awards-strip";

/** Notas mostradas antes do "Ver todas". */
const RATINGS_SHOWN = 18;

type FrT = TFunction<"library">;

export function SummaryTab({ profile }: { profile: GroupMemberProfile }) {
  const { t } = useTranslation("library");
  const { totals } = profile;
  const tiles = totals && [
    { label: t("fr.s.played"), value: formatMinutes(totals.minutes) },
    { label: t("gp.metric.finished"), value: String(totals.finished) },
    { label: t("fr.s.full"), value: String(totals.fullCompletions) },
    { label: t("fr.s.achievements"), value: String(totals.achievements) },
    {
      label: t("fr.s.streak"),
      value: t("gp.val.streak", { count: totals.streak, n: totals.streak }),
    },
    { label: t("fr.s.library"), value: String(totals.games) },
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
          <h2 className="display-sm">{t("fr.s.playing")}</h2>
          {profile.playing.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("fr.s.nothingPlaying")}</p>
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
          <h2 className="display-sm">{t("fr.s.recent")}</h2>
          {profile.recentlyFinished.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("fr.s.noneFinished")}</p>
          ) : (
            <GameGrid
              games={profile.recentlyFinished}
              keyOf={(g) => `${g.igdbId}-${g.type}-${g.completedOn}`}
              detail={(g) =>
                [
                  t(`fr.done.${g.type}`),
                  formatDate(g.completedOn),
                  g.rating !== null && t("fr.s.rated", { score: formatRating(g.rating) }),
                ]
                  .filter(Boolean)
                  .join(" · ")
              }
            />
          )}
        </section>
      )}

      {profile.yearAwards && <YearAwardsStrip awards={profile.yearAwards} />}

      {profile.ratings && <RatingsSection ratings={profile.ratings} t={t} />}
    </div>
  );
}

const formatRating = (rating: number) =>
  rating.toLocaleString(currentLocale() === "en" ? "en-US" : "pt-BR", { maximumFractionDigits: 1 });

/** A nota de cada jogo, da maior para a menor. */
function RatingsSection({ ratings, t }: { ratings: GroupMemberGame[]; t: FrT }) {
  const { t: tc } = useTranslation("common");
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? ratings : ratings.slice(0, RATINGS_SHOWN);
  return (
    <section className="space-y-3">
      <h2 className="display-sm">{t("fr.s.ratings")}</h2>
      {ratings.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("fr.s.noRatings")}</p>
      ) : (
        <>
          <GameGrid
            games={shown}
            keyOf={(g) => String(g.igdbId)}
            detail={(g) =>
              t("fr.s.ratingDetail", {
                score: formatRating(g.rating!),
                status: tc(`status.${g.status}`),
              })
            }
            statusOf={(g) => tc(`status.${g.status}`)}
          />
          {ratings.length > RATINGS_SHOWN && (
            <Button variant="outline" size="sm" onClick={() => setShowAll((v) => !v)}>
              {showAll ? t("fr.s.showLess") : t("fr.s.seeAll", { n: ratings.length })}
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
  statusOf,
}: {
  games: T[];
  detail: (game: T) => string;
  /** Um jogo pode aparecer mais de uma vez (replays): a chave diz qual. */
  keyOf: (game: T) => string;
  /** O status (ou nada), para o texto de acessibilidade da capa. */
  statusOf?: (game: T) => string;
}) {
  const { t } = useTranslation("library");
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {games.map((game) => (
        <li key={keyOf(game)}>
          <Link
            to="/game/$igdbId"
            params={{ igdbId: game.igdbId }}
            className="block space-y-1"
            title={
              statusOf
                ? t("fr.s.gameTitle", { name: game.name, status: statusOf(game) })
                : game.name
            }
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
