import { formatMinutes } from "./format";
import { formatBrl } from "./money";
import { DEFAULT_LOCALE, type Locale, sharedText } from "./i18n";

// Personalidade de gamer: a partir de alguns números do perfil (os "sinais"), cada arquétipo diz
// se combina com a pessoa e com que força (0,5 a 1). O mais forte vira a personalidade e os
// seguintes, os traços. Função pura: o servidor junta os sinais e a tela, o /friend e o MCP só
// mostram. Os textos são neutros (sem "você"), para servirem ao perfil próprio e ao de um amigo.

/** Os números de que os arquétipos precisam. Proporções vão de 0 a 1; null = sem dado. */
export interface PersonalitySignals {
  /** Jogos com tempo jogado ou alguma conclusão. */
  gamesStarted: number;
  gamesFinished: number;
  /** Jogos com 100% (a maior conclusão possível). */
  fullCompletions: number;
  totalMinutes: number;
  /** O jogo mais jogado e a fatia dele nas horas. */
  topGame: { name: string; share: number } | null;
  /** Fatias das horas: jogos indie, multiplayer/sem fim, de 10+ anos (ou emulados), novos. */
  indieShare: number;
  multiplayerShare: number;
  retroShare: number;
  freshShare: number;
  /** Fatia das horas, entre os jogos com duração conhecida, em jogos de 40h ou mais. */
  longGameShare: number | null;
  /** Dos zerados com duração conhecida, a fatia dos de até 10h (e quantos são). */
  shortFinished: { share: number; count: number } | null;
  /** Gêneros distintos e quão espalhadas as horas estão entre eles (entropia normalizada). */
  genreCount: number;
  genreSpread: number;
  /** Jogos com lista de conquistas: quantos, a média desbloqueada e quantos completos. */
  achievements: { games: number; avgUnlocked: number; perfect: number } | null;
  ratings: { count: number; average: number } | null;
  /** Jogos na fila de próximos. */
  backlog: number;
  /** Compras com preço (fora assinaturas). */
  purchases: { count: number; avgCents: number } | null;
  /** Média por dia nos últimos 90 dias (sessões registradas). */
  recentDailyMinutes: number;
  /** Ritmo das sessões cronometradas do último ano (null com pouco tempo cronometrado). */
  rhythm: {
    timedMinutes: number;
    /** 0h–6h, 6h–12h e 18h–24h. */
    dawnShare: number;
    morningShare: number;
    nightShare: number;
  } | null;
  /** Fatia das horas do último ano no sábado e no domingo (null com pouco tempo). */
  weekendShare: number | null;
  /** Duração típica de uma sessão (null com poucas sessões). */
  medianSessionMinutes: number | null;
  bestStreakDays: number;
}

const archetypeIds = [
  "hardcore",
  "completionist",
  "trophyHunter",
  "explorer",
  "eclectic",
  "authentic",
  "nostalgic",
  "trendy",
  "loyal",
  "social",
  "epic",
  "shortStory",
  "marathoner",
  "sprinter",
  "owl",
  "earlyBird",
  "weekendWarrior",
  "steady",
  "critic",
  "enthusiast",
  "collector",
  "bargainHunter",
  "casual",
] as const;
type ArchetypeId = (typeof archetypeIds)[number];

export interface PersonalityTrait {
  id: ArchetypeId;
  title: string;
  emoji: string;
  description: string;
  /** O porquê, com números (uma frase). */
  fact: string;
  /** 0,5 (passou raspando) a 1 (o arquétipo em pessoa). */
  score: number;
}

export interface GamerPersonality {
  /** null: ainda não dá para dizer (jogou pouco). */
  main: PersonalityTrait | null;
  /** Até `MAX_TRAITS` traços além da principal, do mais forte ao mais fraco. */
  traits: PersonalityTrait[];
}

const MAX_TRAITS = 3;

interface Archetype {
  id: ArchetypeId;
  title: string;
  emoji: string;
  description: string;
  /** Força (0,5–1) e o porquê; null se não combina ou falta dado. */
  match: (s: PersonalitySignals) => { score: number; fact: string } | null;
}

/**
 * 0,5 ao chegar em `start` e 1 em `full` (ou além). Abaixo de `start`, null. Com `full` menor
 * que `start`, a régua é invertida (quanto menor, mais forte).
 */
export function strength(value: number, start: number, full: number): number | null {
  const progress = (value - start) / (full - start);
  if (progress < 0) return null;
  return 0.5 + 0.5 * Math.min(1, progress);
}

const tr = (locale: Locale) => sharedText("personality", locale);
const countGames = (locale: Locale, n: number) => tr(locale)("count.games", { count: n });

const pctOf = (share: number) => `${Math.round(share * 100)}%`;
const hoursOf = (minutes: number) => formatMinutes(Math.round(minutes));

function when(score: number | null, fact: () => string): { score: number; fact: string } | null {
  return score === null ? null : { score, fact: fact() };
}

const finishRate = (s: PersonalitySignals) =>
  s.gamesStarted > 0 ? s.gamesFinished / s.gamesStarted : 0;

type T = (key: string, values?: Record<string, string | number>) => string;

/**
 * Os arquétipos no idioma pedido. A ordem desempata: em força igual, ganha o que vem antes.
 * Os textos ficam no catálogo `personality` (`./i18n`); os números são formatados no idioma.
 */
function archetypesFor(locale: Locale): Archetype[] {
  const t: T = tr(locale);
  const pct = pctOf;
  const hours = hoursOf;
  const games = (n: number) => countGames(locale, n);
  const numberLocale = locale === "en" ? "en-US" : "pt-BR";
  const archetype = (id: ArchetypeId, emoji: string, match: Archetype["match"]): Archetype => ({
    id,
    emoji,
    title: t(`${id}.title`),
    description: t(`${id}.description`),
    match,
  });

  return [
    archetype("hardcore", "🎮", (s) =>
      when(strength(s.recentDailyMinutes, 120, 300), () =>
        t("hardcore.fact", { time: hours(s.recentDailyMinutes) }),
      ),
    ),
    archetype("completionist", "🏁", (s) =>
      s.gamesFinished < 5
        ? null
        : when(strength(finishRate(s), 0.6, 0.9), () =>
            t("completionist.fact", {
              finished: s.gamesFinished,
              started: s.gamesStarted,
              pct: pct(finishRate(s)),
            }),
          ),
    ),
    archetype("trophyHunter", "🏆", ({ achievements: a, fullCompletions }) => {
      if (!a || a.games < 3) return null;
      const score = Math.max(
        strength(a.avgUnlocked, 0.6, 0.95) ?? 0,
        strength(a.perfect + fullCompletions, 3, 10) ?? 0,
      );
      return when(score || null, () =>
        a.perfect > 0
          ? t("trophyHunter.perfect", { games: games(a.perfect), pct: pct(a.avgUnlocked) })
          : t("trophyHunter.average", { pct: pct(a.avgUnlocked), games: games(a.games) }),
      );
    }),
    archetype("explorer", "🧭", (s) =>
      finishRate(s) > 0.35
        ? null
        : when(strength(s.gamesStarted, 12, 40), () =>
            t("explorer.fact", { started: s.gamesStarted, finished: s.gamesFinished }),
          ),
    ),
    archetype("eclectic", "🎨", (s) =>
      s.genreCount < 6
        ? null
        : when(strength(s.genreSpread, 0.75, 0.92), () =>
            t("eclectic.fact", { count: s.genreCount }),
          ),
    ),
    archetype("authentic", "💎", (s) =>
      s.gamesStarted < 3
        ? null
        : when(strength(s.indieShare, 0.4, 0.8), () =>
            t("authentic.fact", { pct: pct(s.indieShare) }),
          ),
    ),
    archetype("nostalgic", "🕹️", (s) =>
      s.gamesStarted < 3
        ? null
        : when(strength(s.retroShare, 0.35, 0.75), () =>
            t("nostalgic.fact", { pct: pct(s.retroShare) }),
          ),
    ),
    archetype("trendy", "📡", (s) =>
      s.gamesStarted < 3
        ? null
        : when(strength(s.freshShare, 0.45, 0.85), () =>
            t("trendy.fact", { pct: pct(s.freshShare) }),
          ),
    ),
    archetype("loyal", "💍", ({ topGame, gamesStarted }) =>
      !topGame || gamesStarted < 2
        ? null
        : when(strength(topGame.share, 0.4, 0.8), () =>
            t("loyal.fact", { pct: pct(topGame.share), name: topGame.name }),
          ),
    ),
    archetype("social", "👥", (s) =>
      s.gamesStarted < 2
        ? null
        : when(strength(s.multiplayerShare, 0.4, 0.8), () =>
            t("social.fact", { pct: pct(s.multiplayerShare) }),
          ),
    ),
    archetype("epic", "🐉", (s) =>
      s.longGameShare === null
        ? null
        : when(strength(s.longGameShare, 0.5, 0.9), () =>
            t("epic.fact", { pct: pct(s.longGameShare ?? 0) }),
          ),
    ),
    archetype("shortStory", "📖", ({ shortFinished: f }) =>
      !f || f.count < 4
        ? null
        : when(strength(f.share, 0.6, 0.9), () => t("shortStory.fact", { pct: pct(f.share) })),
    ),
    archetype("marathoner", "🏃", ({ medianSessionMinutes: m }) =>
      m === null
        ? null
        : when(strength(m, 120, 240), () => t("session.typical", { time: hours(m) })),
    ),
    archetype("sprinter", "⚡", ({ medianSessionMinutes: m }) =>
      m === null ? null : when(strength(m, 40, 15), () => t("session.typical", { time: hours(m) })),
    ),
    archetype("owl", "🦉", ({ rhythm: r }) => {
      if (!r) return null;
      const score = Math.max(
        strength(r.dawnShare, 0.15, 0.4) ?? 0,
        strength(r.nightShare + r.dawnShare, 0.7, 0.9) ?? 0,
      );
      return when(score || null, () =>
        r.dawnShare >= 0.15
          ? t("owl.dawn", { pct: pct(r.dawnShare) })
          : t("owl.night", { pct: pct(r.nightShare + r.dawnShare) }),
      );
    }),
    archetype("earlyBird", "🌅", ({ rhythm: r }) =>
      !r
        ? null
        : when(strength(r.morningShare, 0.35, 0.6), () =>
            t("earlyBird.fact", { pct: pct(r.morningShare) }),
          ),
    ),
    archetype("weekendWarrior", "⚔️", ({ weekendShare: w }) =>
      w === null
        ? null
        : when(strength(w, 0.55, 0.85), () => t("weekendWarrior.fact", { pct: pct(w) })),
    ),
    archetype("steady", "🔥", ({ bestStreakDays: d }) =>
      when(strength(d, 21, 100), () => t("steady.fact", { days: d })),
    ),
    archetype("critic", "🧐", ({ ratings: r }) =>
      !r || r.count < 5
        ? null
        : when(strength(r.average, 6.5, 4.5), () =>
            t("ratings.fact", {
              average: r.average.toLocaleString(numberLocale),
              count: r.count,
            }),
          ),
    ),
    archetype("enthusiast", "😍", ({ ratings: r }) =>
      !r || r.count < 5
        ? null
        : when(strength(r.average, 8.5, 9.5), () =>
            t("ratings.fact", {
              average: r.average.toLocaleString(numberLocale),
              count: r.count,
            }),
          ),
    ),
    archetype("collector", "📚", (s) =>
      s.backlog < 10
        ? null
        : when(strength(s.backlog / Math.max(1, s.gamesStarted), 1, 3), () =>
            t("collector.fact", { games: games(s.backlog), started: s.gamesStarted }),
          ),
    ),
    archetype("bargainHunter", "🏷️", ({ purchases: p }) =>
      !p || p.count < 5
        ? null
        : when(strength(p.avgCents, 3000, 500), () =>
            t("bargainHunter.fact", { price: formatBrl(p.avgCents, locale), count: p.count }),
          ),
    ),
    // Só como último recurso: força fixa no mínimo, e só para quem jogou algo.
    archetype("casual", "☕", (s) =>
      s.gamesStarted < 1 || s.recentDailyMinutes > 30
        ? null
        : {
            score: 0.5,
            fact:
              s.recentDailyMinutes > 0
                ? t("hardcore.fact", { time: hours(s.recentDailyMinutes) })
                : t("casual.fact", { games: games(s.gamesStarted) }),
          },
    ),
  ];
}

/** A personalidade: o arquétipo mais forte e os próximos como traços. */
export function computePersonality(
  signals: PersonalitySignals,
  locale: Locale = DEFAULT_LOCALE,
): GamerPersonality {
  const matches = archetypesFor(locale).flatMap((archetype, order) => {
    const match = archetype.match(signals);
    if (!match) return [];
    const { id, title, emoji, description } = archetype;
    return [{ order, trait: { id, title, emoji, description, ...match } }];
  });
  const ranked = matches
    .toSorted((a, b) => b.trait.score - a.trait.score || a.order - b.order)
    .map((m) => m.trait);
  // O casual só vale como personalidade: como traço ao lado de outra, diz pouco.
  const [main = null, ...rest] = ranked;
  return { main, traits: rest.filter((t) => t.id !== "casual").slice(0, MAX_TRAITS) };
}
