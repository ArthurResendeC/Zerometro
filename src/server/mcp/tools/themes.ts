import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { ThemeEditor } from "../../../shared/theme-data";
import {
  colorTokensSchema,
  THEME_DESCRIPTION_MAX,
  THEME_NAME_MAX,
  themeDescriptionSchema,
  themeNameSchema,
  themeSeedsSchema,
} from "../../../shared/theme-schema";
import { colorFields } from "../../../shared/theme-tokens";
import { isOfficialThemeId, officialThemes, themeIdSchema } from "../../../shared/themes";
import { THEME_CREATE_FEE, THEME_CREATOR_SHARE, THEME_PRICE } from "../../../shared/economy";
import {
  createTheme,
  createVariant,
  publishTheme,
  updateTheme,
} from "../../services/themes/creation";
import { getVisibleTheme, listThemes } from "../../services/themes";
import { NotFoundError } from "../../errors";
import { getWallet } from "../../services/economy";
import { readOnly, run, type ToolContext, write } from "../lib";
import { msg } from "../../../shared/i18n";

export function registerThemesTools(server: McpServer, { ctx }: ToolContext) {
  // -------------------------------------------------------------------------------------------
  // Temas (os oficiais e os criados pelos perfis do grupo)

  /** O que o modelo precisa saber de um tema no editor (sem o resumo de cores por grupo). */
  const themeEdited = (editor: ThemeEditor) => ({
    theme: editor.theme,
    status: editor.status,
    colors: Object.fromEntries(editor.colors.map((c) => [c.token, c.value])),
    customSounds: editor.sounds !== null,
    balance: getWallet(ctx()).balance,
  });

  const themeTexts = {
    name: themeNameSchema.describe(
      `Nome do tema (até ${THEME_NAME_MAX} caracteres, único no grupo)`,
    ),
    description: themeDescriptionSchema.describe(
      `Descrição curta (até ${THEME_DESCRIPTION_MAX} caracteres)`,
    ),
    price: z
      .number()
      .int()
      .min(THEME_PRICE.min)
      .max(THEME_PRICE.max)
      .describe(`Preço de venda em moedas (${THEME_PRICE.min} a ${THEME_PRICE.max})`),
    seeds: themeSeedsSchema.describe(
      "Modo fácil: poucas cores em #hex (background = fundo, card = cards, foreground = texto, primary = cor principal, border = bordas); o resto sai da base mantendo as relações dela. Para um tema claro a partir de um escuro (ou o contrário), passe pelo menos background, card e foreground.",
    ),
    colors: colorTokensSchema.describe(
      "Modo avançado: token → #hex por cima das sementes (os nomes dos tokens estão em get_theme da base, ex.: --primary, --muted-foreground, --fx-snow)",
    ),
  };

  server.registerTool(
    "list_themes",
    {
      title: "Temas da loja",
      description: `Temas que o usuário pode ver: os oficiais e os criados por perfis do grupo, com posse, preço de agora (null = não está à venda), a base (todo tema criado vem de um oficial e só é usado por quem tem a base) e quem criou. Criar um tema custa ${THEME_CREATE_FEE} moedas; cada venda repassa ${Math.round(THEME_CREATOR_SHARE * 100)}% ao criador.`,
      inputSchema: z.object({
        mine: z.boolean().optional().describe("true: só os que o usuário criou (com rascunhos)"),
      }),
      annotations: readOnly,
    },
    ({ mine }) =>
      run(() => {
        const scope = ctx();
        const themes = listThemes(scope).filter((t) => !mine || t.mine);
        return { themes, balance: getWallet(scope).balance };
      }),
  );

  server.registerTool(
    "get_theme",
    {
      title: "Cores de um tema",
      description:
        "Um tema com todas as cores (token → #hex, com o rótulo de cada uma). Use na base antes de create_theme para ver os tokens e partir das cores dela.",
      inputSchema: z.object({ themeId: themeIdSchema.describe("Id do tema (ex.: caderno, u-3)") }),
      annotations: readOnly,
    },
    ({ themeId }) =>
      run(() => {
        const scope = ctx();
        const theme = getVisibleTheme(scope, themeId);
        if (!theme) throw new NotFoundError(msg("theme.notFound"));
        const summary = listThemes(scope).find((t) => t.id === themeId);
        const fxLabels = isOfficialThemeId(theme.baseId)
          ? officialThemes[theme.baseId].fxLabels
          : undefined;
        return {
          theme: summary ?? { id: theme.id, name: theme.name, baseId: theme.baseId },
          mode: theme.mode,
          colors: colorFields(theme.colors[theme.mode] ?? {}, fxLabels).map((c) => ({
            token: c.token,
            label: c.label,
            group: c.group,
            value: c.value,
          })),
          customSounds: theme.sounds !== null,
        };
      }),
  );

  server.registerTool(
    "create_theme",
    {
      title: "Criar um tema",
      description: `Cria um tema a partir de um oficial que o usuário tem (forma, fontes e efeitos vêm da base; o tema muda as cores). Debita ${THEME_CREATE_FEE} moedas na hora (confirme com o usuário antes) e nasce em rascunho: o usuário já pode usar, editar com update_theme e pôr à venda com publish_theme. As cores precisam ser legíveis (contraste de texto 4.5:1); se não forem, nada é cobrado e o erro diz quais pares falharam.`,
      inputSchema: z.object({
        baseId: themeIdSchema.describe("O tema oficial de base (ex.: caderno)"),
        name: themeTexts.name,
        description: themeTexts.description.optional(),
        price: themeTexts.price.optional(),
        seeds: themeTexts.seeds.optional(),
        colors: themeTexts.colors.optional(),
      }),
      annotations: write,
    },
    (input) => run(() => ({ ...themeEdited(createTheme(ctx(), input)), cost: THEME_CREATE_FEE })),
  );

  server.registerTool(
    "update_theme",
    {
      title: "Editar um rascunho de tema",
      description:
        "Muda um tema do usuário que ainda está em rascunho (sem custo). Tema publicado não muda: para mudar, crie uma variante (create_theme_variant). seeds recalcula todas as cores a partir da base; colors muda tokens avulsos.",
      inputSchema: z.object({
        themeId: themeIdSchema,
        name: themeTexts.name.optional(),
        description: themeTexts.description.optional(),
        price: themeTexts.price.optional(),
        seeds: themeTexts.seeds.optional(),
        colors: themeTexts.colors.optional(),
      }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ themeId, ...patch }) => run(() => themeEdited(updateTheme(ctx(), themeId, patch))),
  );

  server.registerTool(
    "publish_theme",
    {
      title: "Pôr um tema à venda",
      description: `Põe um tema do usuário à venda na loja do grupo (precisa de preço). Depois de publicado, o tema não muda mais (só o admin edita). Cada venda rende ${Math.round(THEME_CREATOR_SHARE * 100)}% do preço ao criador.`,
      inputSchema: z.object({ themeId: themeIdSchema }),
      annotations: { ...write, idempotentHint: true },
    },
    ({ themeId }) => run(() => themeEdited(publishTheme(ctx(), themeId))),
  );

  server.registerTool(
    "create_theme_variant",
    {
      title: "Variante de um tema publicado",
      description: `Copia um tema publicado do usuário num rascunho novo, para mudar (é outro item na loja: quem comprou o original não ganha a variante). Debita ${THEME_CREATE_FEE} moedas (confirme antes).`,
      inputSchema: z.object({ themeId: themeIdSchema }),
      annotations: write,
    },
    ({ themeId }) =>
      run(() => ({ ...themeEdited(createVariant(ctx(), themeId)), cost: THEME_CREATE_FEE })),
  );
}
