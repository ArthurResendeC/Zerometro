// Os rótulos de status e de conclusão do site, no idioma atual. Ficam no catálogo `common` (o
// shared só tem o português, que o servidor e o MCP usam).

import type { CompletionType, GameStatus } from "@shared/domain";
import { i18n, tNs } from "@/lib/i18n";

const common = { ns: "common" } as const;

/** Os ids dos temas oficiais (os nomes deles vêm do catálogo, não do servidor). */
const OFFICIAL_THEME_IDS: ReadonlySet<string> = new Set([
  "cartucho",
  "minimal",
  "ladrao-fantasma",
  "fosforo",
  "tijolinho",
  "fliperama",
  "janela-azul",
  "minimal-claro",
  "alto-contraste",
  "caderno",
  "costa-neon",
  "cinzas",
  "reino-esquecido",
  "noite-neon",
  "submundo",
  "pedra-antiga",
  "mesa-de-cartas",
  "fazendinha",
  "ilha",
  "platina",
  "abobora",
  "noite-feliz",
]);
const isOfficialId = (id: string) => OFFICIAL_THEME_IDS.has(id);

export const statusName = (status: GameStatus) => i18n.t(`status.${status}`, common);

export const completionTypeName = (type: CompletionType) =>
  i18n.t(`completionType.${type}`, common);

export const completionBadgeName = (type: CompletionType) =>
  i18n.t(`completionBadge.${type}`, common);

/** Nome e descrição de um tema oficial no idioma atual; os temas dos perfis mantêm o próprio nome. */
export const themeName = (theme: { id?: string; name: string }) =>
  theme.id !== undefined && isOfficialId(theme.id)
    ? tNs("misc", `theme.${theme.id}.name`)
    : theme.name;

export const themeDescription = (theme: { id?: string; description: string }) =>
  theme.id !== undefined && isOfficialId(theme.id)
    ? tNs("misc", `theme.${theme.id}.description`)
    : theme.description;

/** Nome de um pacote de som oficial no idioma atual. */
export const soundPackName = (id: string) => tNs("misc", `pack.${id}.name`);
