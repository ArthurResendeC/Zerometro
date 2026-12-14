// A entrada no site: quem não entrou cai na tela de login, o token errado avisa, e o token do admin
// leva à biblioteca (e a sessão sobrevive a um recarregamento).
import { expect, test } from "bun:test";

import { describeE2E, useApp } from "@tests/e2e/support";

describeE2E("entrada", () => {
  const app = useApp();

  test("sem entrar, a biblioteca manda para a tela de login e guarda para onde ia", async () => {
    const page = await app.open("/library");
    await page.waitForURL(/\/login\?redirect=/);
    await page.getByRole("heading", { name: "Zerômetro" }).waitFor();
    expect(new URL(page.url()).searchParams.get("redirect")).toContain("/library");
  });

  test("um token errado mostra o aviso, e a tela continua no login", async () => {
    const page = await app.open("/login");
    await page.getByRole("button", { name: "Sou o admin: entrar com o token" }).click();
    await page.getByLabel("Token da instância").fill("x".repeat(40));
    await page.getByRole("button", { name: "Entrar", exact: true }).click();

    const alert = page.getByRole("alert");
    await alert.waitFor();
    expect(await alert.textContent()).toContain("Token incorreto");
    expect(new URL(page.url()).pathname).toBe("/login");
  });

  test("o token do admin entra na biblioteca, e a sessão sobrevive a um recarregamento", async () => {
    const context = await app.context();
    await app.signInAsAdmin(context);
    const page = await context.newPage();
    await page.goto("/library");

    await page.getByRole("heading", { name: "Biblioteca" }).waitFor();
    await page.reload();
    await page.getByRole("heading", { name: "Biblioteca" }).waitFor();
    expect(new URL(page.url()).pathname).toBe("/library");
  });
});
