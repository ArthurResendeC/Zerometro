import { formatScore } from "../../../shared/ratings";
import type { CSSProperties } from "react";
import { formatMinutes } from "../../../shared/format";
import { genreLabel } from "../../../shared/genres";
import { profileTitle } from "../../../shared/recap-text";
import type { YearRecap, YearRecapImageSlideId } from "../../../shared/year-recap";
import {
  criticJoke,
  gamesJoke,
  genresJokes,
  hoursJoke,
  hoursLabel,
  introLine,
  monthName,
  rhythmJokes,
  trophiesJoke,
  weekdayName,
  yearComparison,
  yearRecapText,
} from "../../../shared/year-recap-text";
import type { RecapLook, RecapPalette } from "./look";
import {
  Cover,
  type Covers,
  ellipsis,
  flex,
  Label,
  Logo,
  pixel,
  radius,
  Root,
  text,
} from "./parts";

// As imagens da retrospectiva do ano: a geral (stories 9:16 ou paisagem 16:9), com o jogo do ano
// e os números, e a de cada slide (stories). Os slides do ano são variações de um mesmo desenho
// (título, número grande, frases, piadas e capas), montado por `slideContent`. O quiz e o
// mata-mata não viram imagem (o jogo do ano aparece na geral e no resumo); compras também não.

export interface YearLayoutProps {
  recap: YearRecap;
  covers: Covers;
  look: RecapLook;
}

/** Os jogos com capa em alguma imagem do ano (para baixar as capas de uma vez). */
export function yearCoverGames(recap: YearRecap) {
  return [
    ...(recap.award ? [recap.award] : []),
    ...recap.topGames,
    ...recap.newGames.slice(0, 3),
    ...recap.finished.slice(0, 8),
    ...(recap.ratings.best ? [recap.ratings.best] : []),
  ];
}

const col = (style: CSSProperties = {}) => flex({ flexDirection: "column", ...style });

function Joke({ look, size, children }: { look: RecapLook; size: number; children: string }) {
  return (
    <div style={flex({ alignItems: "flex-start", marginTop: size * 0.5 })}>
      <svg
        width={size * 0.5}
        height={size * 0.5}
        viewBox="0 0 24 24"
        style={{ marginTop: size * 0.25, marginRight: size * 0.4, flexShrink: 0 }}
      >
        <polygon points="2,0 22,12 2,24" fill="currentColor" />
      </svg>
      <div style={{ ...text(look, size, "currentColor"), lineHeight: 1.15 }}>{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// A imagem geral

function Tile({
  look,
  label,
  value,
  size,
}: {
  look: RecapLook;
  label: string;
  value: string;
  size: number;
}) {
  return (
    <div
      style={col({
        flexGrow: 1,
        flexBasis: 0,
        minWidth: 0,
        backgroundColor: look.c.card,
        border: `3px solid ${look.c.border}`,
        borderRadius: radius(look),
        padding: size * 0.5,
      })}
    >
      <Label look={look} size={size * 0.34} style={ellipsis}>
        {label}
      </Label>
      <div style={{ ...text(look, size, look.c.cardFg), ...ellipsis, marginTop: size * 0.3 }}>
        {value}
      </div>
    </div>
  );
}

function Tiles({
  look,
  recap,
  size,
  gap,
}: {
  look: RecapLook;
  recap: YearRecap;
  size: number;
  gap: number;
}) {
  const s = yearRecapText(look.locale);
  const tiles = [
    { label: s("summary.games"), value: String(recap.gamesPlayed) },
    { label: s("summary.finished"), value: String(recap.finishedSummary.games) },
    { label: s("summary.achievements"), value: String(recap.achievements.unlocked) },
  ];
  return (
    <div style={flex({ gap, width: "100%" })}>
      {tiles.map((tile) => (
        <Tile key={tile.label} look={look} label={tile.label} value={tile.value} size={size} />
      ))}
    </div>
  );
}

/** O jogo do ano (ou, sem voto, o mais jogado) com a capa grande. */
function Champion({
  look,
  recap,
  covers,
  cover,
  size,
}: YearLayoutProps & { cover: number; size: number }) {
  const s = yearRecapText(look.locale);
  const game = recap.award ?? recap.topGames[0];
  if (!game) return null;
  return (
    <div style={flex({ alignItems: "center" })}>
      <Cover
        look={look}
        covers={covers}
        imageId={game.coverImageId}
        name={game.name}
        width={cover}
      />
      <div style={col({ marginLeft: size, flexGrow: 1, flexBasis: 0, minWidth: 0 })}>
        <Label look={look} size={size * 0.45}>
          {recap.award ? s("award.title") : s("games.title")}
        </Label>
        <div
          style={{
            ...text(look, size * 1.4),
            marginTop: size * 0.3,
            lineClamp: 3,
            display: "block",
          }}
        >
          {game.name}
        </div>
      </div>
    </div>
  );
}

function Hours({ look, recap, size }: { look: RecapLook; recap: YearRecap; size: number }) {
  const s = yearRecapText(look.locale);
  return (
    <div style={col()}>
      <Label look={look} size={size * 0.25}>
        {s("hours.title")}
      </Label>
      <div style={{ ...pixel(look, size, look.c.primary), marginTop: size * 0.2 }}>
        {hoursLabel(recap.totalMinutes, look.locale)}
      </div>
      <div style={{ ...text(look, size * 0.42, look.c.muted), marginTop: size * 0.15 }}>
        {yearComparison(recap, look.locale)}
      </div>
    </div>
  );
}

function Header({ look, recap, size }: { look: RecapLook; recap: YearRecap; size: number }) {
  const s = yearRecapText(look.locale);
  return (
    <div style={col()}>
      <Label look={look} size={size * 0.45}>
        {s("kicker")}
      </Label>
      <div style={{ ...pixel(look, size * 1.6), marginTop: size * 0.3 }}>{String(recap.year)}</div>
      {recap.inProgress && (
        <div style={{ ...text(look, size * 0.7, look.c.muted), marginTop: size * 0.2 }}>
          {s("partial", { year: recap.year })}
        </div>
      )}
    </div>
  );
}

function TopCovers({
  look,
  recap,
  covers,
  width,
  gap,
}: YearLayoutProps & { width: number; gap: number }) {
  const games = recap.topGames.filter((g) => g.gameId !== recap.award?.gameId).slice(0, 4);
  if (games.length === 0) return null;
  return (
    <div style={flex({ gap })}>
      {games.map((game) => (
        <Cover
          key={game.gameId}
          look={look}
          covers={covers}
          imageId={game.coverImageId}
          name={game.name}
          width={width}
        />
      ))}
    </div>
  );
}

export function YearStoryLayout(props: YearLayoutProps) {
  const { look, recap } = props;
  return (
    <Root look={look} style={{ padding: 76 }}>
      <Logo look={look} size={40} />
      <div style={flex({ marginTop: 56 })}>
        <Header look={look} recap={recap} size={60} />
      </div>
      <div style={flex({ marginTop: 56 })}>
        <Hours look={look} recap={recap} size={130} />
      </div>
      <div style={flex({ marginTop: 64 })}>
        <Champion {...props} cover={260} size={48} />
      </div>
      <div style={flex({ marginTop: 48 })}>
        <TopCovers {...props} width={170} gap={28} />
      </div>
      <div style={flex({ marginTop: "auto" })}>
        <Tiles look={look} recap={recap} size={56} gap={20} />
      </div>
    </Root>
  );
}

export function YearWideLayout(props: YearLayoutProps) {
  const { look, recap } = props;
  return (
    <Root look={look} style={{ padding: 64, flexDirection: "row" }}>
      <div style={col({ width: 760, flexShrink: 0 })}>
        <Logo look={look} size={34} />
        <div style={flex({ marginTop: 48 })}>
          <Header look={look} recap={recap} size={54} />
        </div>
        <div style={flex({ marginTop: 48 })}>
          <Hours look={look} recap={recap} size={112} />
        </div>
        <div style={flex({ marginTop: "auto" })}>
          <Tiles look={look} recap={recap} size={46} gap={16} />
        </div>
      </div>
      <div style={col({ flexGrow: 1, marginLeft: 72, minWidth: 0, justifyContent: "center" })}>
        <Champion {...props} cover={300} size={44} />
        <div style={flex({ marginTop: 56 })}>
          <TopCovers {...props} width={150} gap={24} />
        </div>
      </div>
    </Root>
  );
}

// ---------------------------------------------------------------------------
// Um slide

interface SlideContent {
  kicker: string;
  /** O número ou o nome grande. */
  big?: string;
  headline?: string;
  lines: string[];
  jokes: string[];
  covers: { imageId: string | null; name: string }[];
}

const capitalize = (word: string) => word.charAt(0).toLocaleUpperCase() + word.slice(1);

const cover = (g: { coverImageId: string | null; name: string }) => ({
  imageId: g.coverImageId,
  name: g.name,
});

function slideContent(id: YearRecapImageSlideId, recap: YearRecap, look: RecapLook): SlideContent {
  const { locale } = look;
  const s = yearRecapText(locale);
  switch (id) {
    case "intro":
      return {
        kicker: s("kicker"),
        big: String(recap.year),
        lines: [introLine(recap, locale)],
        jokes: [],
        covers: [],
      };
    case "hours":
      return {
        kicker: s("hours.title"),
        big: hoursLabel(recap.totalMinutes, locale),
        lines: [
          yearComparison(recap, locale),
          s("hours.days", { played: recap.playedDays, total: recap.daysInYear }),
          s("hours.run", { count: recap.longestRun }),
        ],
        jokes: [hoursJoke(recap, locale)],
        covers: [],
      };
    case "rhythm":
      return {
        kicker: s("rhythm.title"),
        headline: profileTitle(recap.profile, locale) ?? undefined,
        lines: [
          recap.bestMonth &&
            s("rhythm.bestMonth", { month: capitalize(monthName(recap.bestMonth.month, locale)) }),
          recap.favoriteWeekday &&
            s("rhythm.weekday", { weekday: weekdayName(recap.favoriteWeekday.weekday, locale) }),
          recap.longestSession &&
            s("rhythm.longest", {
              duration: formatMinutes(recap.longestSession.minutes),
              game: recap.longestSession.name,
            }),
        ].filter((line): line is string => Boolean(line)),
        jokes: rhythmJokes(recap, locale),
        covers: [],
      };
    case "games":
      return {
        kicker: s("games.title"),
        headline: recap.topGames[0]?.name,
        lines: recap.topGames
          .slice(0, 5)
          .map((g, i) => `${i + 1}. ${g.name} · ${formatMinutes(g.minutes)}`),
        jokes: [gamesJoke(recap, locale)].filter((j): j is string => j !== null),
        covers: recap.topGames.slice(0, 4).map(cover),
      };
    case "genres":
      return {
        kicker: s("genres.title"),
        headline: recap.topGenres[0] && genreLabel(recap.topGenres[0].genre, locale),
        lines: [
          ...recap.topGenres.map(
            (g) => `${genreLabel(g.genre, locale)} · ${formatMinutes(g.minutes)}`,
          ),
          ...(recap.platforms.length > 0
            ? [recap.platforms.map((p) => p.platform).join(" · ")]
            : []),
        ],
        jokes: genresJokes(recap, locale),
        covers: [],
      };
    case "discoveries":
      return {
        kicker: s("discoveries.title"),
        headline: s("discoveries.new", { count: recap.newGames.length }),
        lines: recap.returningGames
          .slice(0, 2)
          .map((g) => s("discoveries.back", { game: g.name, days: g.daysAway })),
        jokes: recap.returningGames.length > 0 ? [s("joke.comeback")] : [],
        covers: recap.newGames.slice(0, 3).map(cover),
      };
    case "trophies":
      return {
        kicker: s("trophies.title"),
        headline: s("trophies.finished", { count: recap.finishedSummary.games }),
        lines: [
          recap.achievements.unlocked > 0 &&
            s("trophies.achievements", { count: recap.achievements.unlocked }),
          recap.achievements.rarest &&
            s("trophies.rarest", {
              title: recap.achievements.rarest.title,
              rarity: `${recap.achievements.rarest.rarity}%`,
            }),
        ].filter((line): line is string => Boolean(line)),
        jokes: [trophiesJoke(recap, locale)].filter((j): j is string => j !== null),
        covers: recap.finished.slice(0, 4).map(cover),
      };
    case "critic":
      return {
        kicker: s("critic.title"),
        big:
          recap.ratings.average === null ? undefined : formatScore(recap.ratings.average, locale),
        lines: [
          s("critic.count", { count: recap.ratings.count }),
          recap.ratings.best &&
            s("critic.best", {
              game: recap.ratings.best.name,
              rating: formatScore(recap.ratings.best.rating, locale),
            }),
          recap.ratings.worst &&
            s("critic.worst", {
              game: recap.ratings.worst.name,
              rating: formatScore(recap.ratings.worst.rating, locale),
            }),
        ].filter((line): line is string => Boolean(line)),
        jokes: [criticJoke(recap, locale)].filter((j): j is string => j !== null),
        covers: recap.ratings.best ? [cover(recap.ratings.best)] : [],
      };
    case "summary":
      return {
        kicker: s("summary.title", { year: recap.year }),
        headline: recap.award?.name ?? s("award.none"),
        lines: [
          `${s("summary.hours")}: ${hoursLabel(recap.totalMinutes, locale)}`,
          `${s("summary.games")}: ${recap.gamesPlayed}`,
          `${s("summary.finished")}: ${recap.finishedSummary.games}`,
          `${s("summary.achievements")}: ${recap.achievements.unlocked}`,
        ],
        jokes: [],
        covers: recap.award ? [cover(recap.award)] : [],
      };
  }
}

/** As cores de cada slide do ano, nas mesmas cores dos slides do recap. */
function slideColors(id: YearRecapImageSlideId, c: RecapPalette) {
  const map: Record<YearRecapImageSlideId, keyof RecapPalette["slides"]> = {
    intro: "intro",
    hours: "summary",
    rhythm: "profile",
    games: "games",
    genres: "genres",
    discoveries: "discoveries",
    trophies: "trophies",
    critic: "moments",
    summary: "summary",
  };
  return c.slides[map[id]];
}

export function YearSlideLayout({
  id,
  recap,
  covers,
  look,
}: YearLayoutProps & { id: YearRecapImageSlideId }) {
  const { bg, fg } = slideColors(id, look.c);
  const content = slideContent(id, recap, look);
  const s = yearRecapText(look.locale);
  return (
    <Root look={look} style={{ backgroundColor: bg, color: fg, padding: "72px 56px 56px" }}>
      <div
        style={{
          ...pixel(look, 26, fg),
          textTransform: "uppercase",
          letterSpacing: 1,
          opacity: 0.8,
        }}
      >
        {content.kicker}
      </div>
      <div style={col({ flexGrow: 1, justifyContent: "center", minHeight: 0 })}>
        {content.big && <div style={pixel(look, 120, fg)}>{content.big}</div>}
        {content.headline && (
          <div style={{ ...pixel(look, 44, fg), marginTop: 24, lineClamp: 3, display: "block" }}>
            {content.headline}
          </div>
        )}
        {content.covers.length > 0 && (
          <div style={flex({ gap: 24, marginTop: 40 })}>
            {content.covers.map((c) => (
              <Cover
                key={`${c.imageId}-${c.name}`}
                look={{ ...look, c: { ...look.c, fg } }}
                covers={covers}
                imageId={c.imageId}
                name={c.name}
                width={content.covers.length === 1 ? 300 : 210}
              />
            ))}
          </div>
        )}
        <div style={col({ marginTop: 40 })}>
          {content.lines.map((line) => (
            <div key={line} style={{ ...text(look, 58, fg), ...ellipsis, marginTop: 14 }}>
              {line}
            </div>
          ))}
        </div>
        <div style={col({ marginTop: 28 })}>
          {content.jokes.map((joke) => (
            <Joke key={joke} look={look} size={56}>
              {joke}
            </Joke>
          ))}
        </div>
      </div>
      <div
        style={flex({
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 28,
          borderTop: `4px solid ${fg}`,
        })}
      >
        <div style={pixel(look, 30, fg)}>Zerômetro</div>
        <div style={{ ...text(look, 46, fg), opacity: 0.8 }}>
          {s("title", { year: recap.year })}
        </div>
      </div>
    </Root>
  );
}
