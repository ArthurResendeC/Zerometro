import type { ThemeStatus } from "@shared/theme-data";

/** Como cada status aparece (na loja, em "Meus temas" e no admin). */
export const themeStatusLabels: Record<ThemeStatus, string> = {
  draft: "Rascunho",
  published: "À venda",
  unpublished: "Fora da loja",
  hidden: "Oculto pelo admin",
};
