import type { server } from "./shared/i18n/locales/pt-BR/server";
import type { validation } from "./shared/i18n/locales/pt-BR/validation";
import type { ptBR } from "./web/locales";

// Tipos das chaves de tradução (de API e site): `t("nav.library")` só compila se a chave existir
// no namespace. Os catálogos em português são a referência dos dois idiomas.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    keySeparator: false;
    nsSeparator: false;
    resources: { server: typeof server; validation: typeof validation } & typeof ptBR;
  }
}
