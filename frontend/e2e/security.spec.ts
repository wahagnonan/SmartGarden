import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function registerUser(page: Page, user: { username: string; email: string; password: string }) {
  await page.goto("/register", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Nom d'utilisateur").fill(user.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
  await page.getByLabel("Confirmer le mot de passe").fill(user.password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function createGreenhouse(page: Page, name: string, location: string) {
  await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Créer une serre" }).click();
  await page.getByLabel("Nom de la serre").fill(name);
  await page.getByLabel("Localisation").fill(location);
  await page.getByRole("button", { name: "Créer", exact: true }).click();
}

async function logout(page: Page) {
  await page.getByRole("button", { name: "Menu utilisateur" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();
}

test.describe("Isolation entre utilisateurs", () => {
  test("un utilisateur ne voit pas les serres d'un autre utilisateur", async ({ page }) => {
    const user1 = uniqueUser("iso-u1");
    const user2 = uniqueUser("iso-u2");
    const greenhouseName = `Serre Privée ${user1.username}`;

    await registerUser(page, user1);
    await createGreenhouse(page, greenhouseName, "Zone secrète");
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();

    await logout(page);

    await registerUser(page, user2);
    await logout(page);

    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Nom d'utilisateur").fill(user2.username);
    await page.getByLabel("Mot de passe").fill(user2.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("0 serre", { exact: false })).toBeVisible();
    await expect(page.getByText(greenhouseName)).not.toBeVisible();
  });

  test("un utilisateur non connecté ne peut pas accéder aux pages protégées", async ({ page }) => {
    const protectedPages = [
      "/dashboard",
      "/dashboard/serres",
    ];

    for (const url of protectedPages) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("la page de login ne doit pas exposer de données privées", async ({ page }) => {
    const user1 = uniqueUser("leak-test");
    await registerUser(page, user1);

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user1.username}` }),
    ).toBeVisible();

    await logout(page);

    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user1.username}` }),
    ).not.toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Connexion" }),
    ).toBeVisible();
  });
});
