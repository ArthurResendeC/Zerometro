import { z } from "zod";

// O que cada um deixa os amigos verem no /friend dele, seção por seção. Fica nos ajustes de
// quem é visto; o servidor só manda para os amigos o que estiver ligado.

const groupSections = [
  // Resumo
  "totals",
  "playing",
  "finished",
  "ratings",
  "yearAwards",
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

/** As seções de cada aba, na ordem da tela (e dos ajustes). Os nomes e as explicações ficam no site. */
export const groupSectionsByTab: Record<GroupTab, GroupSection[]> = {
  summary: ["totals", "playing", "finished", "ratings", "yearAwards"],
  stats: ["heatmap", "breakdown", "timeline", "rhythm", "records", "purchases"],
  profile: [
    "personality",
    "criteria",
    "developers",
    "franchises",
    "genres",
    "gameModes",
    "platforms",
  ],
};

export const tabOfSection = Object.fromEntries(
  groupTabs.flatMap((tab) => groupSectionsByTab[tab].map((section) => [section, tab])),
) as Record<GroupSection, GroupTab>;
