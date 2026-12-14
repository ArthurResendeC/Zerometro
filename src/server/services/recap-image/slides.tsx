import type { CSSProperties, ReactNode } from "react";
import { completionTypeLabel } from "../../../shared/domain";
import { formatMinutes } from "../../../shared/format";
import { genreLabel } from "../../../shared/genres";
import type { Recap } from "../../../shared/recap";
import type { RecapSlideId } from "../../../shared/recap-slides";
import {
  comparison,
  dayLabel,
  periodLabel,
  profileFacts,
  profileTitle,
  recapKicker,
} from "../../../shared/recap-text";
import type { RecapLook, RecapTx } from "./look";
import { Cover, type Covers, ellipsis, flex, IMAGE_SCALE, radius, Root } from "./parts";

// A imagem de cada slide do recap (stories 1080×1920), espelhando os slides da web
// (src/web/features/recap/recap-slides.tsx) no tema do usuário: as cores de cada slide são as de
// `slideThemes` na web (look.ts) e a tipografia, a do tema. Os tamanhos são os da web no Cartucho
// (moldura de 450px de largura) vezes K, então dá para comparar um com o outro.

const K = IMAGE_SCALE;
const u = (n: number) => Math.round(n * K);

interface Theme {
  bg: string;
  fg: string;
}

/** "#rrggbb" + opacidade → rgba (o `bg-current/20` da web). */
function alpha(hex: string, a: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** A tipografia da web (styles.css) no tema: tamanhos em px da web, no Cartucho. */
function slideStyles(look: RecapLook) {
  const scaled = (font: RecapLook["display"], scale: number) => (size: number, line: number) =>
    ({
      fontFamily: font.family,
      fontWeight: font.weight,
      fontSize: u(size * scale),
      lineHeight: `${u(line * scale)}px`,
    }) satisfies CSSProperties;
  const display = scaled(look.display, look.displayScale);
  const body = scaled(look.body, look.textScale);
  return {
    tx: look.tx,
    locale: look.locale,
    look,
    display,
    body,
    displayXs: {
      ...display(10, 12),
      textTransform: "uppercase",
      letterSpacing: u(0.4),
    } satisfies CSSProperties,
    displaySm: display(12, 16),
    displayMd: display(16, 24),
    displayLg: display(24, 32),
    textSm: body(20, 24),
    textLg: body(26, 28),
    textXl: body(28, 32),
    text2xl: body(32, 36),
  };
}
type SlideStyles = ReturnType<typeof slideStyles>;

const dim: CSSProperties = { opacity: 0.8 };
const clamp = (lines: number): CSSProperties => ({ display: "block", lineClamp: lines });
const col = (style: CSSProperties = {}) => flex({ flexDirection: "column", ...style });

interface SlideProps {
  recap: Recap;
  covers: Covers;
  theme: Theme;
  t: SlideStyles;
  /** Ícone da conquista mais rara, já em data URI. */
  achievementIcon: string | null;
}

export function SlideLayout({
  id,
  recap,
  covers,
  look,
  achievementIcon,
}: {
  id: RecapSlideId;
  recap: Recap;
  covers: Covers;
  look: RecapLook;
  achievementIcon: string | null;
}) {
  const theme = look.c.slides[id];
  const t = slideStyles(look);
  const props: SlideProps = { recap, covers, theme, t, achievementIcon };
  return (
    <Root
      look={look}
      style={{
        backgroundColor: theme.bg,
        color: theme.fg,
        padding: `${u(28)}px ${u(20)}px ${u(20)}px`,
      }}
    >
      <div style={col({ flexGrow: 1, minHeight: 0 })}>{slideBody(id, props)}</div>
      <Footer recap={recap} theme={theme} t={t} />
    </Root>
  );
}

function slideBody(id: RecapSlideId, props: SlideProps): ReactNode {
  switch (id) {
    case "intro":
      return <IntroSlide {...props} />;
    case "games":
      return <GamesSlide {...props} />;
    case "genres":
      return <GenresSlide {...props} />;
    case "discoveries":
      return <DiscoveriesSlide {...props} />;
    case "moments":
      return <MomentsSlide {...props} />;
    case "profile":
      return <ProfileSlide {...props} />;
    case "trophies":
      return <TrophiesSlide {...props} />;
    case "summary":
      return <SummarySlide {...props} />;
    case "empty":
      return <EmptySlide {...props} />;
  }
}

// ---------------------------------------------------------------------------
// Peças

/** Marca e período no rodapé: o slide sozinho ainda diz de onde veio. */
function Footer({ recap, theme, t }: { recap: Recap; theme: Theme; t: SlideStyles }) {
  return (
    <div
      style={flex({
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: u(16),
        paddingTop: u(12),
        borderTop: `${u(2)}px solid ${alpha(theme.fg, 0.3)}`,
      })}
    >
      <div style={flex(t.displaySm)}>Zerômetro</div>
      <div style={{ ...t.textSm, ...dim }}>{footerPeriod(recap, t)}</div>
    </div>
  );
}

/** O rótulo pequeno em caixa alta (o `display-xs` da web). */
function Caps({ t, children, style }: { t: SlideStyles; children: string; style?: CSSProperties }) {
  return <div style={{ ...t.displayXs, ...dim, ...style }}>{children}</div>;
}

/** "Semana de 9 a 15 de nov." / "Outubro de 2026". */
function footerPeriod(recap: Recap, t: SlideStyles): string {
  const label = periodLabel(recap.period, recap.from, recap.to, t.locale);
  return recap.period === "week"
    ? t.tx("image.footer.week", { period: label })
    : label[0]!.toUpperCase() + label.slice(1);
}

function Kicker({ t, children }: { t: SlideStyles; children: string }) {
  return <Caps t={t}>{children}</Caps>;
}

function Title({ t, children }: { t: SlideStyles; children: ReactNode }) {
  return <div style={{ ...t.displayMd, marginTop: u(8) }}>{children}</div>;
}

/** Triângulo/seta desenhado (a fonte pixel não tem ▲ ▼ ▶). */
function Arrow({
  dir,
  size,
  style,
}: {
  dir: "up" | "down" | "same" | "right";
  size: number;
  style?: CSSProperties;
}) {
  const s = u(size);
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      style={{ marginRight: u(6), flexShrink: 0, ...style }}
    >
      {dir === "up" && <polygon points="0,22 12,2 24,22" fill="currentColor" />}
      {dir === "down" && <polygon points="0,2 24,2 12,22" fill="currentColor" />}
      {dir === "same" && <rect x="2" y="8" width="20" height="8" fill="currentColor" />}
      {dir === "right" && <polygon points="2,0 22,12 2,24" fill="currentColor" />}
    </svg>
  );
}

/** "12h 40min" com as horas grandes e os minutos menores. */
function BigTime({
  t,
  minutes,
  style,
}: {
  t: SlideStyles;
  minutes: number;
  style?: CSSProperties;
}) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  const { display } = t.look;
  const size = (n: number) => u(n * t.look.displayScale);
  return (
    <div
      style={flex({
        alignItems: "baseline",
        fontFamily: display.family,
        fontWeight: display.weight,
        lineHeight: 1,
        ...style,
      })}
    >
      {h > 0 && <span style={{ fontSize: size(40) }}>{h}h</span>}
      {(m > 0 || h === 0) && (
        <span style={{ fontSize: size(h > 0 ? 20 : 40), marginLeft: h > 0 ? u(8) : 0 }}>
          {m}min
        </span>
      )}
    </div>
  );
}

function Bar({ ratio, theme, t }: { ratio: number; theme: Theme; t: SlideStyles }) {
  const r = radius(t.look, u(4));
  return (
    <div style={flex({ height: u(8), backgroundColor: alpha(theme.fg, 0.2), borderRadius: r })}>
      <div
        style={{
          width: `${Math.max(ratio, 0.02) * 100}%`,
          backgroundColor: theme.fg,
          borderRadius: r,
        }}
      />
    </div>
  );
}

function Fact({
  t,
  label,
  value,
  hint,
}: {
  t: SlideStyles;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div style={col()}>
      <Caps t={t}>{label}</Caps>
      <div style={{ ...t.displayMd, marginTop: u(6) }}>{value}</div>
      {hint && <div style={{ ...t.textSm, ...dim, marginTop: u(4) }}>{hint}</div>}
    </div>
  );
}

/** Capas em três colunas (estreias e zerados). */
function CoverGrid<T extends { gameId: number; name: string; coverImageId: string | null }>({
  t,
  covers,
  games,
  caption,
}: {
  t: SlideStyles;
  covers: Covers;
  games: T[];
  caption: (game: T) => string;
}) {
  // Largura útil de 400px (450 − padding), três colunas com 12px entre elas.
  const width = u((400 - 24) / 3);
  return (
    <div style={flex({ marginTop: u(12), gap: u(12) })}>
      {games.map((game) => (
        <div key={game.gameId} style={col({ width })}>
          <Cover
            look={t.look}
            covers={covers}
            imageId={game.coverImageId}
            name={game.name}
            width={width}
          />
          <div style={{ ...t.textSm, ...clamp(2), marginTop: u(8) }}>{game.name}</div>
          <div style={{ ...t.textSm, ...dim }}>{caption(game)}</div>
        </div>
      ))}
    </div>
  );
}

const ofPeriod = (recap: Recap, tx: RecapTx) => tx(`image.of.${recap.period}`);
const inPeriod = (recap: Recap, tx: RecapTx) => tx(`image.in.${recap.period}`);
const partialNote = (recap: Recap, tx: RecapTx) => tx(`image.partial.${recap.period}`);

// ---------------------------------------------------------------------------
// Slides

function IntroSlide({ recap, theme, t }: SlideProps) {
  const { trend, text } = comparison(
    recap.period,
    recap.totalMinutes,
    recap.previousMinutes,
    t.locale,
  );
  const max = Math.max(...recap.daily.map((d) => d.minutes), 1);
  const isWeek = recap.period === "week";
  const gap = isWeek ? u(8) : u(1);
  const barsHeight = u(96);

  return (
    <>
      <Kicker t={t}>{recapKicker(recap.period, recap.from, t.locale)}</Kicker>
      <div style={{ ...t.textLg, ...dim, marginTop: u(4) }}>
        {periodLabel(recap.period, recap.from, recap.to, t.locale)}
      </div>

      <div style={col({ marginTop: "auto" })}>
        <Caps t={t}>{t.tx("image.introTime")}</Caps>
        <BigTime t={t} minutes={recap.totalMinutes} style={{ marginTop: u(12) }} />
        <div style={flex({ ...t.textLg, alignItems: "center", marginTop: u(12) })}>
          <Arrow dir={trend} size={12} />
          {text}
        </div>
      </div>

      <div style={col({ marginTop: u(24) })}>
        <div style={flex({ alignItems: "flex-end", height: barsHeight, gap })}>
          {recap.daily.map((day) => (
            <div
              key={day.date}
              style={{
                flexGrow: 1,
                flexBasis: 0,
                height: day.minutes > 0 ? (day.minutes / max) * barsHeight : u(3),
                backgroundColor:
                  day.date > recap.today
                    ? alpha(theme.fg, 0.1)
                    : day.minutes === 0
                      ? alpha(theme.fg, 0.25)
                      : theme.fg,
              }}
            />
          ))}
        </div>
        <div
          style={flex({
            ...t.display(8, 12),
            ...dim,
            marginTop: u(6),
            gap: isWeek ? gap : 0,
            justifyContent: "space-between",
          })}
        >
          {isWeek
            ? recap.daily.map((day, i) => (
                <span
                  key={day.date}
                  style={{ flexGrow: 1, flexBasis: 0, display: "flex", justifyContent: "center" }}
                >
                  {t.tx(`image.weekday.${i + 1}`)}
                </span>
              ))
            : [recap.from, recap.to].map((d) => <span key={d}>{Number(d.slice(8))}</span>)}
        </div>
      </div>

      <div
        style={flex({
          marginTop: u(24),
          paddingTop: u(16),
          gap: u(12),
          borderTop: `${u(2)}px solid ${alpha(theme.fg, 0.3)}`,
        })}
      >
        <MiniStat
          t={t}
          label={t.tx("image.tile.days")}
          value={`${recap.playedDays}/${recap.daily.length}`}
        />
        <MiniStat t={t} label={t.tx("image.sessionsLabel")} value={recap.sessions} />
        <MiniStat t={t} label={t.tx("image.stat.games")} value={recap.gamesPlayed} />
      </div>
      {recap.inProgress && (
        <div style={{ ...t.textSm, ...dim, marginTop: u(12) }}>{partialNote(recap, t.tx)}</div>
      )}
    </>
  );
}

function MiniStat({ t, label, value }: { t: SlideStyles; label: string; value: ReactNode }) {
  return (
    <div style={col({ flexGrow: 1, flexBasis: 0 })}>
      <Caps t={t}>{label}</Caps>
      <div style={{ ...t.displaySm, marginTop: u(6) }}>{value}</div>
    </div>
  );
}

function GamesSlide({ recap, covers, t }: SlideProps) {
  const [first, ...rest] = recap.topGames;
  if (!first) return null;
  return (
    <>
      <Kicker t={t}>{t.tx("image.kicker.games")}</Kicker>
      <Title t={t}>{t.tx("image.yourGame", { period: ofPeriod(recap, t.tx) })}</Title>

      <div style={flex({ marginTop: u(20), gap: u(16) })}>
        <Cover
          look={t.look}
          covers={covers}
          imageId={first.coverImageId}
          name={first.name}
          width={u(112)}
        />
        <div style={col({ flexGrow: 1, flexBasis: 0, minWidth: 0 })}>
          <Caps t={t}>#1</Caps>
          <div style={{ ...t.text2xl, ...clamp(3), marginTop: u(4) }}>{first.name}</div>
          <div style={{ ...t.displaySm, marginTop: u(8) }}>{formatMinutes(first.minutes)}</div>
          <div style={{ ...t.textSm, ...dim }}>
            {t.tx("image.sessions", { count: first.sessions })}
          </div>
        </div>
      </div>

      {rest.length > 0 && (
        <div style={col({ marginTop: u(24), gap: u(12) })}>
          {rest.map((game, i) => (
            <div key={game.gameId} style={flex({ alignItems: "center", gap: u(12) })}>
              <div style={{ ...t.displaySm, width: u(20), flexShrink: 0 }}>{i + 2}</div>
              <Cover
                look={t.look}
                covers={covers}
                imageId={game.coverImageId}
                name={game.name}
                width={u(36)}
              />
              <div style={col({ flexGrow: 1, flexBasis: 0, minWidth: 0 })}>
                <div style={{ ...t.textLg, ...ellipsis }}>{game.name}</div>
                <div style={{ ...t.textSm, ...dim }}>{formatMinutes(game.minutes)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ ...t.textSm, ...dim, marginTop: "auto", paddingTop: u(16) }}>
        {t.tx("image.differentGames", { count: recap.gamesPlayed, period: inPeriod(recap, t.tx) })}
      </div>
    </>
  );
}

function GenresSlide({ recap, theme, t }: SlideProps) {
  const [first] = recap.topGenres;
  if (!first) return null;
  return (
    <>
      <Kicker t={t}>Gêneros</Kicker>
      <Title t={t}>Você jogou muito</Title>
      <div style={{ ...t.display(22, 28), marginTop: u(12) }}>
        {genreLabel(first.genre, t.locale)}
      </div>

      <div style={col({ marginTop: u(32), gap: u(16) })}>
        {recap.topGenres.map((genre, i) => (
          <div key={genre.genre} style={col({ gap: u(6) })}>
            <div
              style={flex({ ...t.textLg, alignItems: "baseline", justifyContent: "space-between" })}
            >
              <div style={flex({ alignItems: "baseline", minWidth: 0, ...ellipsis })}>
                <span style={{ ...t.display(10, 12), marginRight: u(8) }}>{i + 1}</span>
                {genreLabel(genre.genre, t.locale)}
              </div>
              <span style={{ ...dim, flexShrink: 0, marginLeft: u(8) }}>
                {formatMinutes(genre.minutes)}
              </span>
            </div>
            <Bar ratio={genre.minutes / first.minutes} theme={theme} t={t} />
          </div>
        ))}
      </div>

      <div style={{ ...t.textSm, ...dim, marginTop: "auto", paddingTop: u(16) }}>
        {t.tx("image.genresNote")}
      </div>
    </>
  );
}

function DiscoveriesSlide({ recap, covers, t }: SlideProps) {
  const fresh = recap.newGames.slice(0, 3);
  const back = recap.returningGames.slice(0, 3);
  return (
    <>
      <Kicker t={t}>{t.tx("image.kicker.discoveries")}</Kicker>
      <Title t={t}>{fresh.length > 0 ? t.tx("image.title.fresh") : t.tx("image.title.back")}</Title>

      <div style={col({ marginTop: "auto", marginBottom: "auto", gap: u(24) })}>
        {fresh.length > 0 && (
          <div style={col()}>
            <Caps t={t}>{t.tx("image.firstTime")}</Caps>
            <CoverGrid
              t={t}
              covers={covers}
              games={fresh}
              caption={(g) => formatMinutes(g.minutes)}
            />
            {recap.newGames.length > fresh.length && (
              <div style={{ ...t.textSm, ...dim, marginTop: u(8) }}>
                E mais {recap.newGames.length - fresh.length}.
              </div>
            )}
          </div>
        )}

        {back.length > 0 && (
          <div style={col()}>
            <Caps t={t}>{t.tx("image.comeBack")}</Caps>
            <div style={col({ marginTop: u(12), gap: u(12) })}>
              {back.map((game) => (
                <div key={game.gameId} style={flex({ alignItems: "center", gap: u(12) })}>
                  <Cover
                    look={t.look}
                    covers={covers}
                    imageId={game.coverImageId}
                    name={game.name}
                    width={u(36)}
                  />
                  <div style={col({ flexGrow: 1, flexBasis: 0, minWidth: 0 })}>
                    <div style={{ ...t.textLg, ...ellipsis }}>{game.name}</div>
                    <div style={{ ...t.textSm, ...dim }}>depois de {game.daysAway} dias parado</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function MomentsSlide({ recap, t }: SlideProps) {
  const { bestDay, longestSession, longestRun } = recap;
  return (
    <>
      <Kicker t={t}>{t.tx("image.kicker.moments")}</Kicker>
      <Title t={t}>{t.tx("image.title.moments")}</Title>
      <div style={col({ marginTop: "auto", marginBottom: "auto", gap: u(28) })}>
        {bestDay && (
          <Fact
            t={t}
            label={t.tx("image.bestDay")}
            value={formatMinutes(bestDay.minutes)}
            hint={dayLabel(bestDay.date, t.locale)}
          />
        )}
        {longestSession && (
          <Fact
            t={t}
            label={t.tx("image.longest")}
            value={formatMinutes(longestSession.minutes)}
            hint={longestSession.name}
          />
        )}
        {longestRun >= 2 && (
          <Fact
            t={t}
            label={t.tx("image.moreStreak")}
            value={t.tx("image.days", { count: longestRun })}
            hint={t.tx("image.streakHint")}
          />
        )}
      </div>
    </>
  );
}

function ProfileSlide({ recap, t }: SlideProps) {
  return (
    <>
      <Kicker t={t}>{t.tx("image.kicker.profile")}</Kicker>
      <div style={{ ...t.displayLg, marginTop: "auto" }}>
        {profileTitle(recap.profile, t.locale)}
      </div>
      <div style={col({ ...t.textXl, marginTop: u(24), gap: u(8) })}>
        {profileFacts(recap.profile, t.locale).map((fact) => (
          <div key={fact} style={flex({ alignItems: "flex-start" })}>
            <Arrow dir="right" size={10} style={{ marginTop: u(9) }} />
            {fact}
          </div>
        ))}
      </div>
      <div style={{ ...t.textSm, ...dim, marginTop: "auto", paddingTop: u(16) }}>
        {t.tx("image.profileNote")}
      </div>
    </>
  );
}

/** Abaixo disso, a conquista é rara de verdade: "só 4,2% dos jogadores". */
const RARE_PERCENT = 20;

function rarityText(rarity: number, t: SlideStyles): string {
  const value = t.tx("image.rarity.value", {
    value: new Intl.NumberFormat(t.locale === "en" ? "en-US" : "pt-BR", {
      maximumFractionDigits: 1,
    }).format(rarity),
  });
  return t.tx(rarity < RARE_PERCENT ? "image.rarity.rare" : "image.rarity.common", { value });
}

function TrophiesSlide({ recap, covers, theme, achievementIcon, t }: SlideProps) {
  const { finished, achievements } = recap;
  const shown = finished.slice(0, 3);
  const rarest = achievements.rarest;
  return (
    <>
      <Kicker t={t}>{t.tx("image.kicker.trophies")}</Kicker>
      <Title t={t}>
        {finished.length > 0 ? t.tx("image.title.done") : t.tx("image.title.achievements")}
      </Title>

      <div style={col({ marginTop: "auto", marginBottom: "auto", gap: u(24) })}>
        {shown.length > 0 && (
          <div style={col()}>
            <Caps t={t}>{t.tx("image.finishedGames", { count: finished.length })}</Caps>
            <CoverGrid
              t={t}
              covers={covers}
              games={shown}
              caption={(g) => completionTypeLabel(g.type, t.locale)}
            />
          </div>
        )}

        {achievements.unlocked > 0 && (
          <div style={col()}>
            <Caps t={t}>
              {t.tx("image.achievementsIn", {
                achievements: t.tx("image.achievementsCount", { count: achievements.unlocked }),
                games: t.tx("image.gamesCount", { count: achievements.games }),
              })}
            </Caps>
            {rarest && (
              <div
                style={flex({
                  alignItems: "center",
                  gap: u(12),
                  marginTop: u(12),
                  padding: u(12),
                  backgroundColor: alpha(theme.fg, 0.1),
                  borderRadius: radius(t.look),
                })}
              >
                {achievementIcon && (
                  <img
                    alt=""
                    src={achievementIcon}
                    width={u(56)}
                    height={u(56)}
                    style={{
                      flexShrink: 0,
                      border: `${u(2)}px solid ${theme.fg}`,
                      borderRadius: radius(t.look, u(8)),
                    }}
                  />
                )}
                <div style={col({ flexGrow: 1, flexBasis: 0, minWidth: 0 })}>
                  <Caps t={t}>{t.tx("image.rarest")}</Caps>
                  <div style={{ ...t.textLg, ...clamp(2), marginTop: u(4) }}>{rarest.title}</div>
                  <div style={{ ...t.textSm, ...dim }}>
                    {rarest.gameName} · {rarityText(rarest.rarity, t)}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function SummarySlide({ recap, covers, t }: SlideProps) {
  const [topGame] = recap.topGames;
  const [topGenre] = recap.topGenres;
  const stats: [string, ReactNode][] = [
    [t.tx("image.stat.time"), formatMinutes(recap.totalMinutes)],
    [t.tx("image.stat.daysPlayed"), `${recap.playedDays}/${recap.daily.length}`],
    [t.tx("image.stat.topGenre"), topGenre ? genreLabel(topGenre.genre, t.locale) : "—"],
    [t.tx("image.stat.games"), recap.gamesPlayed],
    [t.tx("image.stat.finished"), recap.finished.length],
    [t.tx("image.stat.achievements"), recap.achievements.unlocked],
  ];
  return (
    <>
      <Kicker t={t}>{recapKicker(recap.period, recap.from, t.locale)}</Kicker>
      <div style={{ ...t.textLg, ...dim, marginTop: u(4) }}>
        {periodLabel(recap.period, recap.from, recap.to, t.locale)}
      </div>

      {topGame && (
        <div style={flex({ alignItems: "center", gap: u(16), marginTop: u(20) })}>
          <Cover
            look={t.look}
            covers={covers}
            imageId={topGame.coverImageId}
            name={topGame.name}
            width={u(80)}
          />
          <div style={col({ flexGrow: 1, flexBasis: 0, minWidth: 0 })}>
            <Caps t={t}>Jogo nº 1</Caps>
            <div style={{ ...t.textXl, ...clamp(2), marginTop: u(4) }}>{topGame.name}</div>
          </div>
        </div>
      )}

      <div style={flex({ flexWrap: "wrap", marginTop: u(24), rowGap: u(20), columnGap: u(16) })}>
        {stats.map(([label, value]) => (
          <div key={label} style={col({ width: u((400 - 16) / 2), minWidth: 0 })}>
            <Caps t={t} style={{ opacity: 1, color: t.look.c.muted }}>
              {label}
            </Caps>
            <div style={{ ...t.textXl, ...ellipsis, marginTop: u(4) }}>{value}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function EmptySlide({ recap, t }: SlideProps) {
  const isWeek = recap.period === "week";
  return (
    <>
      <Kicker t={t}>{recapKicker(recap.period, recap.from, t.locale)}</Kicker>
      <div style={{ ...t.textLg, ...dim, marginTop: u(4) }}>
        {periodLabel(recap.period, recap.from, recap.to, t.locale)}
      </div>
      <div style={{ ...t.displayMd, marginTop: "auto" }}>
        {t.tx(isWeek ? "image.empty.week" : "image.empty.month")}
      </div>
      <div style={{ ...t.textXl, ...dim, marginTop: u(16), marginBottom: "auto" }}>
        {recap.inProgress
          ? t.tx("image.stillTime", {
              period: t.tx(isWeek ? "image.period.week" : "image.period.month"),
            })
          : t.tx("image.rest")}
      </div>
    </>
  );
}
