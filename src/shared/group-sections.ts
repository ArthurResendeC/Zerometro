import { z } from "zod";

// O que cada um deixa os amigos verem no /amigo dele, seção por seção. Fica nos ajustes de
// quem é visto; o servidor só manda para os amigos o que estiver ligado.

export const groupSections = [
  // Resumo
  "totals",
  "playing",
  "finished",
  "ratings",
  // Estatísticas
  "heatmap",
  "breakdown",
  "timeline",
  "rhythm",
  "records",
  "purchases",
  // Perfil de gamer
  "personality",
  "criteria",
  "developers",
  "franchises",
  "genres",
  "gameModes",
  "platforms",
] as const;
export type GroupSection = (typeof groupSections)[number];

const knownSections: ReadonlySet<string> = new Set(groupSections);

/**
 * Só o que mudou do padrão fica guardado: seção nova entra com o padrão dela. Seção que deixou de
 * existir (publishers, séries, temas, perspectiva) é descartada em vez de invalidar o resto.
 */
export const groupSectionsSchema = z.preprocess(
  (value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).filter(([key]) => knownSections.has(key)))
      : value,
  z.partialRecord(z.enum(groupSections), z.boolean()),
);
export type GroupSectionsSetting = z.infer<typeof groupSectionsSchema>;

/** Tudo ligado, menos o que mostra dinheiro. */
const hiddenByDefault: ReadonlySet<GroupSection> = new Set(["purchases"]);

export function isSectionShared(setting: GroupSectionsSetting, section: GroupSection): boolean {
  return setting[section] ?? !hiddenByDefault.has(section);
}

export function sharedSections(setting: GroupSectionsSetting): GroupSection[] {
  return groupSections.filter((section) => isSectionShared(setting, section));
}

export const groupTabs = ["summary", "stats", "profile"] as const;
export type GroupTab = (typeof groupTabs)[number];

export const groupTabLabels: Record<GroupTab, string> = {
  summary: "Resumo",
  stats: "Estatísticas",
  profile: "Perfil de gamer",
};

export interface GroupSectionInfo {
  section: GroupSection;
  label: string;
  /** O que mais a seção revela, quando não é óbvio pelo nome. */
  hint?: string;
}

/** As seções de cada aba, na ordem da tela (e dos ajustes). */
export const groupSectionsByTab: Record<GroupTab, GroupSectionInfo[]> = {
  summary: [
    { section: "totals", label: "Totais", hint: "Horas, zerados, 100%, conquistas e biblioteca" },
    { section: "playing", label: "Jogando" },
    { section: "finished", label: "Zerou por último" },
    { section: "ratings", label: "Notas", hint: "A nota de cada jogo, em todo lugar do grupo" },
  ],
  stats: [
    { section: "heatmap", label: "Atividade", hint: "Quanto jogou em cada dia" },
    { section: "breakdown", label: "Gêneros e jogos mais jogados" },
    { section: "timeline", label: "Linha do tempo" },
    { section: "rhythm", label: "Ritmo", hint: "Dias da semana e horários" },
    { section: "records", label: "Recordes e zerados" },
    {
      section: "purchases",
      label: "Comprei × zerei",
      hint: "Mostra quanto gastou e o custo por hora",
    },
  ],
  profile: [
    {
      section: "personality",
      label: "Personalidade",
      hint: "O arquétipo e os traços, com os números que os explicam (ritmo, horas, notas…)",
    },
    {
      section: "criteria",
      label: "Onde os jogos se destacam",
      hint: "A média dos critérios da avaliação",
    },
    { section: "developers", label: "Desenvolvedoras" },
    { section: "franchises", label: "Franquias" },
    { section: "genres", label: "Gêneros" },
    { section: "gameModes", label: "Modos de jogo" },
    { section: "platforms", label: "Plataformas" },
  ],
};

export const tabOfSection = Object.fromEntries(
  groupTabs.flatMap((tab) => groupSectionsByTab[tab].map(({ section }) => [section, tab])),
) as Record<GroupSection, GroupTab>;
