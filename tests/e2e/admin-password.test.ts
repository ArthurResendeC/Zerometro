// O admin que só entrou com o token gera em Ajustes o próprio link de senha nova, define a senha e
// passa a entrar como @owner.
import { expect, test } from "bun:test";

import { describeE2E, useApp } from "@tests/e2e/support";

describeE2E("senha do admin", () => {
  const app = useApp();

  test("o admin gera o próprio link, define a senha e entra como @owner", async () => {
    const context = await app.context();
    await app.signInAsAdmin(context);
    const page = await context.newPage();
    await page.goto("/settings?section=admin");

    const ownRow = page.getByRole("listitem").filter({ hasText: "@owner" });
    await ownRow.getByRole("button", { name: "Senha nova" }).click();
    const link = await page.locator("input[readonly]").inputValue();
    expect(link).toContain("/invite/");

    const reset = await (await app.context()).newPage();
    await reset.goto(link);
    await reset.getByText("@owner").waitFor();
    await reset.getByLabel("Senha", { exact: true }).fill("senha-do-admin-123");
    await reset.getByLabel("Repita a senha").fill("senha-do-admin-123");
    await reset.getByRole("button", { name: "Salvar senha e entrar" }).click();
    await reset.waitForURL((url) => !url.pathname.startsWith("/invite"));

    const login = await app.open("/login");
    await login.getByLabel("@apelido").fill("owner");
    await login.getByLabel("Senha", { exact: true }).fill("senha-do-admin-123");
    await login.getByRole("button", { name: "Entrar", exact: true }).click();
    await login.getByRole("heading", { name: "Início" }).waitFor();
    expect(new URL(login.url()).pathname).not.toBe("/login");
  });
});
