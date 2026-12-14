// Os rótulos de status e de conclusão do site, no idioma atual (catálogo `common`), e os nomes
// dos temas oficiais e dos pacotes de som (catálogo `store` do shared, que o servidor também usa).

import type { CompletionType, GameStatus } from "@shared/domain";
import { isSoundPackId, soundPackText } from "@shared/items";
import { isOfficialThemeId, officialThemeText } from "@shared/themes";
import { currentLocale, i18n } from "@/lib/i18n";

const common = { ns: "common" } as const;

export const statusName = (status: GameStatus) => i18n.t(`status.${status}`, common);

export const completionTypeName = (type: CompletionType) =>
  i18n.t(`completionType.${type}`, common);

export const completionBadgeName = (type: CompletionType) =>
  i18n.t(`completionBadge.${type}`, common);

/** Nome e descrição de um tema oficial no idioma atual; os temas dos perfis mantêm o próprio nome. */
export const themeName = (theme: { id?: string; name: string }) =>
  isOfficialThemeId(theme.id) ? officialThemeText(theme.id, currentLocale()).name : theme.name;

export const themeDescription = (theme: { id?: string; description: string }) =>
  isOfficialThemeId(theme.id)
    ? officialThemeText(theme.id, currentLocale()).description
    : theme.description;

/** Nome e descrição de um pacote de som no idioma atual. */
export const soundPackName = (id: string) =>
  isSoundPackId(id) ? soundPackText(id, currentLocale()).name : id;

export const soundPackDescription = (id: string) =>
  isSoundPackId(id) ? soundPackText(id, currentLocale()).description : "";
