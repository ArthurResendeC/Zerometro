import { common as enCommon } from "./en/common";
import { library as enLibrary } from "./en/library";
import { settings as enSettings } from "./en/settings";
import { shell as enShell } from "./en/shell";
import { common } from "./pt-BR/common";
import { library } from "./pt-BR/library";
import { settings } from "./pt-BR/settings";
import { shell } from "./pt-BR/shell";

// Os textos do site, um namespace por área. Uma área nova entra aqui nos dois idiomas.

export const ptBR = { common, library, shell, settings };

export const resources = {
  "pt-BR": ptBR,
  en: { common: enCommon, library: enLibrary, shell: enShell, settings: enSettings },
} as const satisfies Record<string, Record<keyof typeof ptBR, object>>;
