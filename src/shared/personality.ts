import { formatMinutes } from "./format";
import { formatBrl } from "./money";

// Personalidade de gamer: a partir de alguns números do perfil (os "sinais"), cada arquétipo diz
// se combina com a pessoa e com que força (0,5 a 1). O mais forte vira a personalidade e os
// seguintes, os traços. Função pura: o servidor junta os sinais e a tela, o /amigo e o MCP só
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

export const archetypeIds = [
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
export type ArchetypeId = (typeof archetypeIds)[number];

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

export const MAX_TRAITS = 3;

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

const pct = (share: number) => `${Math.round(share * 100)}%`;
const hours = (minutes: number) => formatMinutes(Math.round(minutes));
const games = (n: number) => `${n} ${n === 1 ? "jogo" : "jogos"}`;

function when(score: number | null, fact: () => string): { score: number; fact: string } | null {
  return score === null ? null : { score, fact: fact() };
}

const finishRate = (s: PersonalitySignals) =>
  s.gamesStarted > 0 ? s.gamesFinished / s.gamesStarted : 0;

/** A ordem desempata: em força igual, ganha o que vem antes. */
export const archetypes: Archetype[] = [
  {
    id: "hardcore",
    title: "Hardcore Gamer",
    emoji: "🎮",
    description: "Joga muito e todo dia: o controle quase não esfria.",
    match: (s) =>
      when(
        strength(s.recentDailyMinutes, 120, 300),
        () => `Média de ${hours(s.recentDailyMinutes)} por dia nos últimos 90 dias.`,
      ),
  },
  {
    id: "completionist",
    title: "Completista",
    emoji: "🏁",
    description: "Começou, termina. Jogo pela metade incomoda.",
    match: (s) =>
      s.gamesFinished < 5
        ? null
        : when(
            strength(finishRate(s), 0.6, 0.9),
            () =>
              `Zerou ${s.gamesFinished} dos ${s.gamesStarted} jogos que começou (${pct(finishRate(s))}).`,
          ),
  },
  {
    id: "trophyHunter",
    title: "Caçador de conquistas",
    emoji: "🏆",
    description: "Créditos finais são só o começo: falta aquela conquista rara.",
    match: ({ achievements: a, fullCompletions }) => {
      if (!a || a.games < 3) return null;
      const score = Math.max(
        strength(a.avgUnlocked, 0.6, 0.95) ?? 0,
        strength(a.perfect + fullCompletions, 3, 10) ?? 0,
      );
      return when(score || null, () =>
        a.perfect > 0
          ? `${games(a.perfect)} com todas as conquistas; média de ${pct(a.avgUnlocked)} por jogo.`
          : `Média de ${pct(a.avgUnlocked)} das conquistas em ${games(a.games)}.`,
      );
    },
  },
  {
    id: "explorer",
    title: "Explorador",
    emoji: "🧭",
    description: "Prova de tudo um pouco: o que vale é a primeira impressão.",
    match: (s) =>
      finishRate(s) > 0.35
        ? null
        : when(
            strength(s.gamesStarted, 12, 40),
            () => `Começou ${s.gamesStarted} jogos e zerou ${s.gamesFinished}.`,
          ),
  },
  {
    id: "eclectic",
    title: "Eclético",
    emoji: "🎨",
    description: "Não tem gênero favorito: RPG hoje, corrida amanhã, puzzle depois.",
    match: (s) =>
      s.genreCount < 6
        ? null
        : when(
            strength(s.genreSpread, 0.75, 0.92),
            () => `As horas se espalham por ${s.genreCount} gêneros, sem um dominante.`,
          ),
  },
  {
    id: "authentic",
    title: "Autêntico",
    emoji: "💎",
    description: "Garimpa os independentes: estúdio pequeno, ideia grande.",
    match: (s) =>
      s.gamesStarted < 3
        ? null
        : when(
            strength(s.indieShare, 0.4, 0.8),
            () => `${pct(s.indieShare)} das horas em jogos independentes.`,
          ),
  },
  {
    id: "nostalgic",
    title: "Nostálgico",
    emoji: "🕹️",
    description: "Clássico é clássico: os jogos antigos continuam na rotação.",
    match: (s) =>
      s.gamesStarted < 3
        ? null
        : when(
            strength(s.retroShare, 0.35, 0.75),
            () => `${pct(s.retroShare)} das horas em jogos com 10 anos ou mais (ou emulados).`,
          ),
  },
  {
    id: "trendy",
    title: "Antenado",
    emoji: "📡",
    description: "Joga o que acabou de sair, enquanto todo mundo ainda está falando.",
    match: (s) =>
      s.gamesStarted < 3
        ? null
        : when(
            strength(s.freshShare, 0.45, 0.85),
            () => `${pct(s.freshShare)} das horas em jogos jogados até 1 ano depois do lançamento.`,
          ),
  },
  {
    id: "loyal",
    title: "Fiel",
    emoji: "💍",
    description: "Tem um jogo do coração e volta para ele sempre.",
    match: ({ topGame, gamesStarted }) =>
      !topGame || gamesStarted < 2
        ? null
        : when(
            strength(topGame.share, 0.4, 0.8),
            () => `${pct(topGame.share)} de todas as horas em ${topGame.name}.`,
          ),
  },
  {
    id: "social",
    title: "Social",
    emoji: "👥",
    description: "Jogo bom é com gente: partidas online, co-op e servidores cheios.",
    match: (s) =>
      s.gamesStarted < 2
        ? null
        : when(
            strength(s.multiplayerShare, 0.4, 0.8),
            () => `${pct(s.multiplayerShare)} das horas em jogos multiplayer ou sem fim.`,
          ),
  },
  {
    id: "epic",
    title: "Aventureiro de longas jornadas",
    emoji: "🐉",
    description: "Jogo de 80 horas não assusta: quanto maior o mundo, melhor.",
    match: (s) =>
      s.longGameShare === null
        ? null
        : when(
            strength(s.longGameShare, 0.5, 0.9),
            () => `${pct(s.longGameShare!)} das horas em jogos de 40h ou mais.`,
          ),
  },
  {
    id: "shortStory",
    title: "Contista",
    emoji: "📖",
    description: "Prefere histórias curtas e bem contadas a épicos sem fim.",
    match: ({ shortFinished: f }) =>
      !f || f.count < 4
        ? null
        : when(strength(f.share, 0.6, 0.9), () => `${pct(f.share)} dos zerados duram até 10h.`),
  },
  {
    id: "marathoner",
    title: "Maratonista",
    emoji: "🏃",
    description: "Quando senta para jogar, é para valer: sessões longas.",
    match: ({ medianSessionMinutes: m }) =>
      m === null ? null : when(strength(m, 120, 240), () => `A sessão típica dura ${hours(m)}.`),
  },
  {
    id: "sprinter",
    title: "Partidas rápidas",
    emoji: "⚡",
    description: "Joga em doses curtas, encaixadas no dia.",
    match: ({ medianSessionMinutes: m }) =>
      m === null ? null : when(strength(m, 40, 15), () => `A sessão típica dura ${hours(m)}.`),
  },
  {
    id: "owl",
    title: "Coruja",
    emoji: "🦉",
    description: "O melhor horário para jogar é quando a casa dorme.",
    match: ({ rhythm: r }) => {
      if (!r) return null;
      const score = Math.max(
        strength(r.dawnShare, 0.15, 0.4) ?? 0,
        strength(r.nightShare + r.dawnShare, 0.7, 0.9) ?? 0,
      );
      return when(score || null, () =>
        r.dawnShare >= 0.15
          ? `${pct(r.dawnShare)} do tempo cronometrado entre meia-noite e 6h.`
          : `${pct(r.nightShare + r.dawnShare)} do tempo cronometrado depois das 18h.`,
      );
    },
  },
  {
    id: "earlyBird",
    title: "Madrugador",
    emoji: "🌅",
    description: "Joga de manhã, antes do mundo acordar.",
    match: ({ rhythm: r }) =>
      !r
        ? null
        : when(
            strength(r.morningShare, 0.35, 0.6),
            () => `${pct(r.morningShare)} do tempo cronometrado entre 6h e meio-dia.`,
          ),
  },
  {
    id: "weekendWarrior",
    title: "Guerreiro de fim de semana",
    emoji: "⚔️",
    description: "Durante a semana, a vida; no sábado e no domingo, o jogo.",
    match: ({ weekendShare: w }) =>
      w === null
        ? null
        : when(strength(w, 0.55, 0.85), () => `${pct(w)} das horas no fim de semana.`),
  },
  {
    id: "steady",
    title: "Constante",
    emoji: "🔥",
    description: "Um pouco todo dia: a ofensiva é sagrada.",
    match: ({ bestStreakDays: d }) =>
      when(strength(d, 21, 100), () => `Recorde de ${d} dias seguidos de ofensiva.`),
  },
  {
    id: "critic",
    title: "Crítico exigente",
    emoji: "🧐",
    description: "Nota alta tem que ser merecida.",
    match: ({ ratings: r }) =>
      !r || r.count < 5
        ? null
        : when(
            strength(r.average, 6.5, 4.5),
            () => `Nota média de ${r.average.toLocaleString("pt-BR")} em ${r.count} avaliações.`,
          ),
  },
  {
    id: "enthusiast",
    title: "Entusiasta",
    emoji: "😍",
    description: "Sabe escolher o que joga, e quase tudo vira favorito.",
    match: ({ ratings: r }) =>
      !r || r.count < 5
        ? null
        : when(
            strength(r.average, 8.5, 9.5),
            () => `Nota média de ${r.average.toLocaleString("pt-BR")} em ${r.count} avaliações.`,
          ),
  },
  {
    id: "collector",
    title: "Colecionador",
    emoji: "📚",
    description: "A fila de próximos cresce mais rápido do que dá para jogar.",
    match: (s) =>
      s.backlog < 10
        ? null
        : when(
            strength(s.backlog / Math.max(1, s.gamesStarted), 1, 3),
            () => `${games(s.backlog)} na fila de próximos, para ${s.gamesStarted} já jogados.`,
          ),
  },
  {
    id: "bargainHunter",
    title: "Caçador de promoções",
    emoji: "🏷️",
    description: "Jogo bom é jogo bom e barato: espera a promoção certa.",
    match: ({ purchases: p }) =>
      !p || p.count < 5
        ? null
        : when(
            strength(p.avgCents, 3000, 500),
            () => `Pagou em média ${formatBrl(p.avgCents)} por jogo (${p.count} compras).`,
          ),
  },
  {
    id: "casual",
    title: "Casual",
    emoji: "☕",
    description: "Jogo é respiro, não obrigação: um pouco quando dá.",
    // Só como último recurso: força fixa no mínimo, e só para quem jogou algo.
    match: (s) =>
      s.gamesStarted < 1 || s.recentDailyMinutes > 30
        ? null
        : {
            score: 0.5,
            fact:
              s.recentDailyMinutes > 0
                ? `Média de ${hours(s.recentDailyMinutes)} por dia nos últimos 90 dias.`
                : `${games(s.gamesStarted)} jogados, sem pressa.`,
          },
  },
];

/** A personalidade: o arquétipo mais forte e os próximos como traços. */
export function computePersonality(signals: PersonalitySignals): GamerPersonality {
  const matches = archetypes.flatMap((archetype, order) => {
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
