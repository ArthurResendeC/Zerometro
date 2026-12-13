import { useTranslation } from "react-i18next";
import type { PeriodBreakdown } from "@shared/stats";
import { GameCover } from "@/components/game-cover";
import { Card } from "@/components/ui/card";
import { genreName } from "@/lib/igdb-labels";
import { BarList } from "./bar-list";

// Gêneros e jogos mais jogados no período: nas Estatísticas e no /friend.

const GENRES_SHOWN = 8;

export function GenresCard({ breakdown }: { breakdown: PeriodBreakdown }) {
  const { t } = useTranslation("library");
  const shown = breakdown.genres.slice(0, GENRES_SHOWN);
  const hidden = breakdown.genres.length - shown.length;
  return (
    <Card className="gap-4">
      <div>
        <h2 className="display-xs text-muted-foreground">{t("st.genres.title")}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t("st.genres.help")}</p>
      </div>
      {shown.length === 0 ? (
        <EmptyPeriod />
      ) : (
        <>
          <BarList
            items={shown.map((g) => ({
              key: g.genre,
              label: genreName(g.genre),
              minutes: g.minutes,
              hint: t("st.gamesCount", { count: g.games, n: g.games }),
            }))}
          />
          {hidden > 0 && (
            <p className="text-xs text-muted-foreground">
              {t("st.genres.more", { count: hidden, n: hidden })}
            </p>
          )}
        </>
      )}
    </Card>
  );
}

export function GamesCard({ breakdown }: { breakdown: PeriodBreakdown }) {
  const { t } = useTranslation("library");
  return (
    <Card className="gap-4">
      <h2 className="display-xs text-muted-foreground">{t("st.games.title")}</h2>
      {breakdown.games.length === 0 ? (
        <EmptyPeriod />
      ) : (
        <BarList
          color="var(--primary)"
          items={breakdown.games.map((game) => ({
            key: game.gameId,
            igdbId: game.igdbId,
            label: game.name,
            minutes: game.minutes,
            leading: (
              <GameCover
                name={game.name}
                imageId={game.coverImageId}
                size="thumb"
                className="w-8 shrink-0"
              />
            ),
          }))}
        />
      )}
    </Card>
  );
}

function EmptyPeriod() {
  const { t } = useTranslation("library");
  return <p className="text-sm text-muted-foreground">{t("st.noPeriod")}</p>;
}
