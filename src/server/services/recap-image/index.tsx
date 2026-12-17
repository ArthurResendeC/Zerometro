import type { ReactNode } from "react";
import { Resvg } from "@resvg/resvg-wasm";
import satori, { type Font } from "satori";
import { formatMinutes } from "../../../shared/format";
import { genreLabel } from "../../../shared/genres";
import { coverUrl } from "../../../shared/igdb";
import { type Recap, recapImageSizes } from "../../../shared/recap";
import { periodLabel, profileTitle, recapKicker } from "../../../shared/recap-text";
import { loadRecapAssets } from "./assets";
import { createThemeFontLoader } from "./fonts";
import {
  fontKey,
  isBundledFont,
  type LookTheme,
  type RecapLook,
  recapLook,
  themeFonts,
  type RecapTx,
} from "./look";
import {
  BigTime,
  Cover,
  type Covers,
  DailyBars,
  ellipsis,
  flex,
  Label,
  type LayoutProps,
  line,
  Logo,
  pixel,
  radius,
  Root,
  text,
  Trend,
} from "./parts";
import { SlideLayout } from "./slides";
import { DEFAULT_LOCALE, type Locale, sharedText } from "../../../shared/i18n";
import type { RecapImageRenderer } from "./api";
import { yearCoverGames, YearSlideLayout, YearStoryLayout, YearWideLayout } from "./year";

// Imagens do recap para compartilhar, no tema do usuário (cores, fontes e forma; ver look.ts): a
// geral (stories 9:16 ou paisagem 16:9) e a de cada slide (stories). O Satori monta o SVG a partir
// do JSX e o resvg (wasm) converte em PNG. As capas, o ícone da conquista e as fontes do tema são
// baixados aqui e embutidos: o SVG não busca nada sozinho.

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export { type RecapImageRenderer, renderRecapImage, renderYearRecapImage } from "./api";

interface RendererOptions {
  fetch?: FetchFn;
  /** Por imagem e por fonte; sem resposta a tempo, entra o quadro com as iniciais (ou a fonte do Cartucho). */
  timeoutMs?: number;
}

/** Imagens guardadas em memória (são poucas e não mudam). */
const MAX_CACHED_IMAGES = 200;

async function toPng(node: ReactNode, width: number, height: number, extraFonts: Font[]) {
  // As do tema primeiro; as do Cartucho ficam de reserva para glifos que faltarem nelas.
  const fonts = [...extraFonts, ...(await loadRecapAssets())];
  const svg = await satori(node, { width, height, fonts });
  // Cópia com um ArrayBuffer próprio (o que o Response/Hono aceita).
  const resvg = new Resvg(svg, { fitTo: { mode: "original" } });
  try {
    const image = resvg.render();
    try {
      return new Uint8Array(image.asPng());
    } finally {
      image.free();
    }
  } finally {
    resvg.free();
  }
}

export function createRecapImageRenderer({
  fetch = globalThis.fetch,
  timeoutMs = 5000,
}: RendererOptions = {}): RecapImageRenderer {
  const cache = new Map<string, string>();
  const loadFont = createThemeFontLoader({ fetch, timeoutMs });

  async function loadImage(url: string): Promise<string | null> {
    const cached = cache.get(url);
    if (cached) return cached;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      const type = res.headers.get("content-type") ?? "";
      if (!res.ok || !/^image\/(jpeg|png)/.test(type)) return null;
      const data = `data:${type.split(";")[0]};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
      if (cache.size >= MAX_CACHED_IMAGES) cache.delete(cache.keys().next().value!);
      cache.set(url, data);
      return data;
    } catch {
      return null;
    }
  }

  /** As capas dos jogos, por image id do IGDB (null = não veio: entra o quadro com as iniciais). */
  async function loadCovers(games: { coverImageId: string | null }[]): Promise<Covers> {
    const ids = [...new Set(games.map((g) => g.coverImageId).filter((id) => id !== null))];
    const loaded = await Promise.all(
      ids.map(async (id) => [id, await loadImage(coverUrl(id, "cover_big"))] as const),
    );
    return new Map(loaded);
  }

  /** O visual do tema, com as fontes dele carregadas (a que não vier volta para a do Cartucho). */
  async function loadLook(
    theme: LookTheme | undefined,
    locale: Locale,
  ): Promise<[RecapLook, Font[]]> {
    const wanted = theme ? themeFonts(theme.baseId) : [];
    const fonts = (await Promise.all(wanted.map(loadFont))).filter((f) => f !== null);
    const loaded = new Set(fonts.map((f) => fontKey({ family: f.name, weight: f.weight ?? 400 })));
    const look = recapLook(theme, (f) => isBundledFont(f) || loaded.has(fontKey(f)));
    return [{ ...look, locale, tx: sharedText("recap", locale) }, fonts];
  }

  return {
    async render(recap, format, theme, locale = DEFAULT_LOCALE) {
      const [covers, [look, fonts]] = await Promise.all([
        loadCovers(recap.topGames),
        loadLook(theme, locale),
      ]);
      const { width, height } = recapImageSizes[format];
      const Layout = format === "story" ? StoryLayout : WideLayout;
      return toPng(<Layout recap={recap} covers={covers} look={look} />, width, height, fonts);
    },

    async renderSlide(recap, slide, theme, locale = DEFAULT_LOCALE) {
      const [covers, icon, [look, fonts]] = await Promise.all([
        loadCovers([
          ...recap.topGames,
          ...recap.newGames,
          ...recap.returningGames,
          ...recap.finished,
        ]),
        recap.achievements.rarest?.iconUrl
          ? loadImage(recap.achievements.rarest.iconUrl)
          : Promise.resolve(null),
        loadLook(theme, locale),
      ]);
      const { width, height } = recapImageSizes.story;
      return toPng(
        <SlideLayout id={slide} recap={recap} covers={covers} look={look} achievementIcon={icon} />,
        width,
        height,
        fonts,
      );
    },

    async renderYear(recap, format, theme, locale = DEFAULT_LOCALE) {
      const [covers, [look, fonts]] = await Promise.all([
        loadCovers(yearCoverGames(recap)),
        loadLook(theme, locale),
      ]);
      const { width, height } = recapImageSizes[format];
      const Layout = format === "story" ? YearStoryLayout : YearWideLayout;
      return toPng(<Layout recap={recap} covers={covers} look={look} />, width, height, fonts);
    },

    async renderYearSlide(recap, slide, theme, locale = DEFAULT_LOCALE) {
      const [covers, [look, fonts]] = await Promise.all([
        loadCovers(yearCoverGames(recap)),
        loadLook(theme, locale),
      ]);
      const { width, height } = recapImageSizes.story;
      return toPng(
        <YearSlideLayout id={slide} recap={recap} covers={covers} look={look} />,
        width,
        height,
        fonts,
      );
    },
  };
}

// ---------------------------------------------------------------------------
// Peças da imagem geral

function Tile({
  look,
  label,
  value,
  size,
  grow = 1,
}: {
  look: RecapLook;
  label: string;
  value: ReactNode;
  size: number;
  grow?: number;
}) {
  return (
    <div
      style={flex({
        flexDirection: "column",
        flexGrow: grow,
        flexBasis: 0,
        minWidth: 0,
        backgroundColor: look.c.card,
        border: `${line(look)}px solid ${look.c.border}`,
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

function tiles(recap: Recap, tx: RecapTx, locale: Locale) {
  const [genre] = recap.topGenres;
  const third =
    recap.finished.length > 0
      ? { label: tx("image.tile.finished"), value: String(recap.finished.length) }
      : { label: tx("image.tile.achievements"), value: String(recap.achievements.unlocked) };
  return [
    { label: tx("image.tile.days"), value: `${recap.playedDays}/${recap.daily.length}`, grow: 1 },
    {
      label: tx("image.tile.topGenre"),
      value: genre ? genreLabel(genre.genre, locale) : "—",
      grow: 1.7,
    },
    { ...third, grow: 1.3 },
  ];
}

function Tiles({
  look,
  recap,
  size,
  gap,
}: {
  look: RecapLook;
  recap: Recap;
  size: number;
  gap: number;
}) {
  return (
    <div style={flex({ gap })}>
      {tiles(recap, look.tx, look.locale).map((tile) => (
        <Tile
          key={tile.label}
          look={look}
          label={tile.label}
          value={tile.value}
          size={size}
          grow={tile.grow}
        />
      ))}
    </div>
  );
}

function Header({ look, recap, size }: { look: RecapLook; recap: Recap; size: number }) {
  return (
    <div style={flex({ flexDirection: "column" })}>
      <Label look={look} size={size * 0.45}>
        {recapKicker(recap.period, recap.from, look.locale)}
      </Label>
      <div style={{ ...text(look, size), marginTop: size * 0.2 }}>
        {periodLabel(recap.period, recap.from, recap.to, look.locale)}
      </div>
    </div>
  );
}

function ProfileBand({ look, recap, size }: { look: RecapLook; recap: Recap; size: number }) {
  const title = profileTitle(recap.profile, look.locale);
  if (!title) return null;
  return (
    <div
      style={flex({
        ...pixel(look, size, look.c.bandFg),
        backgroundColor: look.c.band,
        borderRadius: radius(look),
        padding: `${size * 0.6}px ${size * 0.8}px`,
        alignSelf: "flex-start",
      })}
    >
      {title}
    </div>
  );
}

function EmptyMessage({ look, recap, size }: { look: RecapLook; recap: Recap; size: number }) {
  return (
    <div style={flex({ flexDirection: "column", flexGrow: 1, justifyContent: "center" })}>
      <div style={pixel(look, size)}>
        {look.tx(recap.period === "week" ? "image.empty.week" : "image.empty.month")}
      </div>
      <div style={{ ...text(look, size * 1.6, look.c.muted), marginTop: size }}>
        {look.tx("image.rest")}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stories (1080×1920)

function StoryLayout({ recap, covers, look }: LayoutProps) {
  const [first, ...rest] = recap.topGames;
  const { c } = look;
  return (
    <Root look={look} style={{ padding: 76 }}>
      <Logo look={look} size={40} />
      <div style={flex({ marginTop: 52 })}>
        <Header look={look} recap={recap} size={60} />
      </div>

      {recap.totalMinutes === 0 ? (
        <EmptyMessage look={look} recap={recap} size={36} />
      ) : (
        <>
          <div style={flex({ flexDirection: "column", marginTop: 44 })}>
            <Label look={look} size={26}>
              Tempo jogado
            </Label>
            <div style={flex({ marginTop: 24 })}>
              <BigTime look={look} minutes={recap.totalMinutes} size={120} />
            </div>
            <div style={flex({ marginTop: 20 })}>
              <Trend look={look} recap={recap} size={50} />
            </div>
          </div>

          <div style={flex({ marginTop: 36 })}>
            <DailyBars
              look={look}
              recap={recap}
              height={120}
              gap={recap.period === "week" ? 18 : 6}
            />
          </div>

          {first && (
            <div style={flex({ flexDirection: "column", marginTop: 48 })}>
              <Label look={look} size={26}>
                Mais jogados
              </Label>
              <div style={flex({ marginTop: 28, alignItems: "center" })}>
                <Cover
                  look={look}
                  covers={covers}
                  imageId={first.coverImageId}
                  name={first.name}
                  width={176}
                />
                <div
                  style={flex({
                    flexDirection: "column",
                    marginLeft: 40,
                    flexGrow: 1,
                    flexBasis: 0,
                    minWidth: 0,
                  })}
                >
                  <div style={pixel(look, 28, c.primary)}>#1</div>
                  <div style={{ ...text(look, 72), marginTop: 12, lineClamp: 2, display: "block" }}>
                    {first.name}
                  </div>
                  <div style={{ ...pixel(look, 34), marginTop: 18 }}>
                    {formatMinutes(first.minutes)}
                  </div>
                  <div style={{ ...text(look, 44, c.muted), marginTop: 8 }}>
                    {look.tx("image.sessions", { count: first.sessions })}
                  </div>
                </div>
              </div>
              <div style={flex({ flexDirection: "column", marginTop: 12 })}>
                {rest.map((game, i) => (
                  <div key={game.gameId} style={flex({ alignItems: "center", marginTop: 14 })}>
                    <div style={{ ...pixel(look, 30, c.muted), width: 64 }}>{i + 2}</div>
                    <Cover
                      look={look}
                      covers={covers}
                      imageId={game.coverImageId}
                      name={game.name}
                      width={60}
                    />
                    <div
                      style={{
                        ...text(look, 52),
                        ...ellipsis,
                        marginLeft: 28,
                        flexGrow: 1,
                        flexBasis: 0,
                      }}
                    >
                      {game.name}
                    </div>
                    <div style={{ ...text(look, 48, c.muted), marginLeft: 24 }}>
                      {formatMinutes(game.minutes)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={flex({ flexDirection: "column", marginTop: "auto", paddingTop: 28 })}>
            <ProfileBand look={look} recap={recap} size={26} />
            <div style={flex({ marginTop: 28 })}>
              <Tiles look={look} recap={recap} size={52} gap={20} />
            </div>
          </div>
        </>
      )}
    </Root>
  );
}

// ---------------------------------------------------------------------------
// Paisagem 16:9 (1920×1080)

function WideLayout({ recap, covers, look }: LayoutProps) {
  const games = recap.topGames;
  const genres = recap.topGenres.slice(0, 3);
  const maxGenre = genres[0]?.minutes ?? 1;
  const { c } = look;
  return (
    <Root look={look} style={{ padding: 64, flexDirection: "row" }}>
      <div style={flex({ flexDirection: "column", width: 720, flexShrink: 0 })}>
        <Logo look={look} size={34} />
        <div style={flex({ marginTop: 52 })}>
          <Header look={look} recap={recap} size={58} />
        </div>
        {recap.totalMinutes === 0 ? (
          <EmptyMessage look={look} recap={recap} size={30} />
        ) : (
          <>
            <div style={flex({ flexDirection: "column", marginTop: 48 })}>
              <Label look={look} size={22}>
                Tempo jogado
              </Label>
              <div style={flex({ marginTop: 20 })}>
                <BigTime look={look} minutes={recap.totalMinutes} size={104} />
              </div>
              <div style={flex({ marginTop: 18 })}>
                <Trend look={look} recap={recap} size={44} />
              </div>
            </div>
            <div style={flex({ marginTop: 40 })}>
              <DailyBars
                look={look}
                recap={recap}
                height={130}
                gap={recap.period === "week" ? 14 : 4}
              />
            </div>
            <div style={flex({ marginTop: "auto" })}>
              <Tiles look={look} recap={recap} size={44} gap={16} />
            </div>
          </>
        )}
      </div>

      {games.length > 0 && (
        <div style={flex({ flexDirection: "column", flexGrow: 1, marginLeft: 72, minWidth: 0 })}>
          <Label look={look} size={22}>
            Mais jogados
          </Label>
          <div style={flex({ marginTop: 28, gap: 26 })}>
            {games.map((game, i) => (
              <div key={game.gameId} style={flex({ flexDirection: "column", width: 168 })}>
                <Cover
                  look={look}
                  covers={covers}
                  imageId={game.coverImageId}
                  name={game.name}
                  width={168}
                />
                <div
                  style={flex({
                    marginTop: 16,
                    alignItems: "center",
                    justifyContent: "space-between",
                  })}
                >
                  <span style={pixel(look, 22, i === 0 ? c.primary : c.muted)}>#{i + 1}</span>
                  <span style={text(look, 32, c.muted)}>{formatMinutes(game.minutes)}</span>
                </div>
                <div style={{ ...text(look, 36), marginTop: 8, lineClamp: 2, display: "block" }}>
                  {game.name}
                </div>
              </div>
            ))}
          </div>

          {genres.length > 0 && (
            <div style={flex({ flexDirection: "column", marginTop: 48 })}>
              <Label look={look} size={22}>
                Gêneros
              </Label>
              {genres.map((genre) => (
                <div key={genre.genre} style={flex({ flexDirection: "column", marginTop: 22 })}>
                  <div style={flex({ justifyContent: "space-between", ...text(look, 40) })}>
                    <span style={ellipsis}>{genreLabel(genre.genre, look.locale)}</span>
                    <span style={{ color: c.muted, marginLeft: 20 }}>
                      {formatMinutes(genre.minutes)}
                    </span>
                  </div>
                  <div
                    style={flex({
                      height: 14,
                      marginTop: 8,
                      backgroundColor: c.track,
                      borderRadius: radius(look, 7),
                    })}
                  >
                    <div
                      style={{
                        width: `${(genre.minutes / maxGenre) * 100}%`,
                        backgroundColor: c.primary,
                        borderRadius: radius(look, 7),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={flex({ marginTop: "auto" })}>
            <ProfileBand look={look} recap={recap} size={22} />
          </div>
        </div>
      )}
    </Root>
  );
}
