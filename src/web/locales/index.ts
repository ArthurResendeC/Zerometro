import { common as enCommon } from "./en/common";
import { settings as enSettings } from "./en/settings";
import { shell as enShell } from "./en/shell";
import { common } from "./pt-BR/common";
import { settings } from "./pt-BR/settings";
import { shell } from "./pt-BR/shell";

// Os textos do site, um namespace por área. Uma área nova entra aqui nos dois idiomas.

export const ptBR = { common, shell, settings };

export const resources = {
  "pt-BR": ptBR,
  en: { common: enCommon, shell: enShell, settings: enSettings },
} as const satisfies Record<string, Record<keyof typeof ptBR, object>>;
