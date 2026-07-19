import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "redirect") {
  const user = uniqueUser(prefix);

  await page.goto("/register", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Nom d'utilisateur").fill(user.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
  await page.getByLabel("Confirmer le mot de passe").fill(user.password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  return user;
}

async function logout(page: Page) {
  await page.getByRole("button", { name: "Menu utilisateur" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test.describe("Redirect après connexion - pages protégées", () => {
  const protectedPaths = [
    { path: "/dashboard", expected: "/dashboard" },
    { path: "/dashboard/serres", expected: "/dashboard/serres" },
  ];

  for (const { path, expected } of protectedPaths) {
    test(`redirige vers ${path} après connexion`, async ({ page }) => {
      const user = await register(page, `redirect-${Math.random().toString(16).slice(2, 6)}`);
      await logout(page);

      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/login\?redirect=/);

      await page.getByLabel("Nom d'utilisateur").fill(user.username);
      await page.getByLabel("Mot de passe").fill(user.password);
      await page.getByRole("button", { name: "Se connecter" }).click();

      await expect(page).toHaveURL(new RegExp(expected.replace("/", "\\/") + "$"));
    });
  }

  test("préserve le redirect même après un refresh sur la page login", async ({ page }) => {
    const user = await register(page, "redirect-refresh");
    await logout(page);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard%2Fserres/);

    await page.reload();
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard%2Fserres/);

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/dashboard\/serres$/);
  });

  test("redirect vers /dashboard par défaut si aucun paramètre redirect", async ({ page }) => {
    const user = await register(page, "no-redirect");
    await logout(page);

    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL("/login");

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("redirect vers dashboard/serres/{id} après connexion", async ({ page }) => {
    const user = await register(page, "redirect-detail");
    const greenhouseName = `Serre Redirect ${user.username}`;

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill(greenhouseName);
    await page.getByLabel("Localisation").fill("Zone redirect");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    await page.getByText(greenhouseName).click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);
    const detailUrl = page.url();

    await logout(page);

    await page.goto(detailUrl, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=/);

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(detailUrl);
    await expect(page.getByRole("heading", { name: greenhouseName })).toBeVisible();
  });
});

test.describe("Redirect - cas limites", () => {
  test("redirect avec un chemin invalide redirige vers dashboard", async ({ page }) => {
    const user = await register(page, "bad-redirect");
    await logout(page);

    await page.goto("/login?redirect=%2Fdashboard%2Finexistant", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("redirect avec un redirect absolu ne cause pas d'erreur", async ({ page }) => {
    const user = await register(page, "abs-redirect");
    await logout(page);

    await page.goto("/login?redirect=http%3A%2F%2Fevil.com", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("le bouton 'Créer un compte' depuis login préserve le redirect", async ({ page }) => {
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard%2Fserres/);

    await page.getByRole("link", { name: /Créer un compte/i }).click();
    await expect(page).toHaveURL("/register");
  });

  test("le lien 'Mot de passe oublié' ne préserve pas le redirect", async ({ page }) => {
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard%2Fserres/);

    await page.getByRole("link", { name: /Mot de passe oublié/i }).click();
    await expect(page).toHaveURL("/forgot-password");
  });
});
