// O recap (semana e mês) e a retrospectiva do ano em telas de celular. Na tela baixa a moldura
// encolhe: o slide tem que encolher junto (sem cortar o rodapé), e os botões de cima (compartilhar,
// fechar, trocar o período) e os de baixo (slide anterior e próximo) têm que ficar todos na tela, ao
// alcance do dedo. No fim, o fechar leva de volta às estatísticas.
import { beforeAll, expect, test } from "bun:test";

import { unreachable } from "@tests/e2e/layout";
import { seedStories, storyPage, walkStory } from "@tests/e2e/stories";
import { describeE2E, e2eTimeout, useApp } from "@tests/e2e/support";
import { createDb } from "@server/db/client";
import type { Locator, Page } from "playwright-core";

/** Celulares comuns, do mais estreito ao mais alto. */
const SCREENS = [
  { name: "celular estreito", width: 320, height: 568 },
  { name: "Android compacto", width: 360, height: 640 },
  { name: "iPhone SE", width: 375, height: 667 },
  { name: "iPhone 15", width: 393, height: 852 },
] as const;

interface Story {
  path: string;
  /** O nome do botão (um link) que fecha a tela. */
  close: string;
  /** Os outros botões do topo. */
  header: string[];
}

const stories = (year: number): Story[] => [
  {
    path: "/recap?period=week",
    close: "Fechar o recap",
    header: ["Semana", "Mês", "Compartilhar como imagem", "Semana anterior", "Próxima semana"],
  },
  {
    path: "/recap?period=month",
    close: "Fechar o recap",
    header: ["Semana", "Mês", "Compartilhar como imagem", "Mês anterior", "Próximo mês"],
  },
  {
    path: `/year-recap?year=${year}`,
    close: "Fechar a retrospectiva",
    header: ["Compartilhar como imagem", "Ano anterior", "Próximo ano"],
  },
];

/** Os botões da tela do story: os do topo, o fechar e os de baixo da moldura. */
function controls(page: Page, story: Story): [string, Locator][] {
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  return [
    ...story.header.map((name): [string, Locator] => [name, button(name)]),
    [story.close, page.getByRole("link", { name: story.close, exact: true })],
    ["Slide anterior", button("Slide anterior")],
    ["Próximo slide", button("Próximo slide")],
    // Depois do passeio o story está pausado.
    ["Continuar", button("Continuar")],
  ];
}

/**
 * Os problemas de cada story, um depois do outro (todos navegam na mesma página): o texto de cada
 * slide, o tamanho da moldura e os botões da tela, conferidos no último slide.
 */
async function checkStories(page: Page, [story, ...rest]: Story[]): Promise<string[]> {
  if (!story) return [];
  // O passeio termina no último slide, com o story pausado e a tela ainda aberta.
  const found = await walkStory(page, story.path);
  const box = await page.locator('section[aria-roledescription="carrossel"]').boundingBox();
  if (!box || box.width < 150)
    found.push(`${story.path}: a moldura ficou pequena demais (${box?.width ?? 0}px)`);
  const blocked = await unreachable(page, controls(page, story));
  found.push(...blocked.map((problem) => `${story.path} ${problem}`));
  return [...found, ...(await checkStories(page, rest))];
}

/** Abre cada story e fecha pelo botão do topo, que tem que levar às estatísticas. */
async function closeEach(page: Page, [story, ...rest]: Story[]): Promise<void> {
  if (!story) return;
  await page.goto(story.path);
  await page.getByRole("link", { name: story.close, exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/stats");
  return closeEach(page, rest);
}

describeE2E("recap e retrospectiva no celular", () => {
  const app = useApp();
  let year: number;

  beforeAll(async () => {
    const db = createDb(app.dbPath);
    try {
      year = await seedStories(db);
    } finally {
      db.$client.close();
    }
  }, 60_000);

  for (const screen of SCREENS) {
    test(
      `${screen.name} (${screen.width}×${screen.height}): slides inteiros e botões na tela`,
      async () => {
        const context = await app.context(screen.width, screen.height);
        await app.signInAsAdmin(context);
        const page = await storyPage(context, year);
        expect(await checkStories(page, stories(year))).toEqual([]);
      },
      e2eTimeout(120_000),
    );
  }

  test("o fechar de cada tela volta para as estatísticas, no celular mais estreito", async () => {
    const context = await app.context(320, 568);
    await app.signInAsAdmin(context);
    await closeEach(await storyPage(context, year), stories(year));
  });
});
