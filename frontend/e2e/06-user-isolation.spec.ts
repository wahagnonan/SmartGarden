import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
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

async function register(page: Page, prefix = "iso") {
  const user = uniqueUser(prefix);
  await registerUser(page, user);
  return user;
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
  await expect(page).toHaveURL(/\/login$/);
}

async function login(page: Page, username: string, password: string) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Nom d'utilisateur").fill(username);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("Isolation entre utilisateurs", () => {
  test("l'utilisateur 2 ne voit pas les serres de l'utilisateur 1", async ({ page, context }) => {
    const user1 = uniqueUser("iso-u1");
    const user2 = uniqueUser("iso-u2");
    const greenhouseName = `Serre Privée ${user1.username}`;

    await registerUser(page, user1);
    await createGreenhouse(page, greenhouseName, "Zone secrète");
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();

    await logout(page);

    await registerUser(page, user2);
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("0 serre", { exact: false })).toBeVisible();
    await expect(page.getByText(greenhouseName)).not.toBeVisible();
  });

  test("l'utilisateur 2 ne peut pas accéder au détail de la serre de l'utilisateur 1", async ({ page }) => {
    const user1 = uniqueUser("iso-u1-detail");
    const user2 = uniqueUser("iso-u2-detail");

    await registerUser(page, user1);
    await createGreenhouse(page, "Serre Secrète User1", "Zone cachée");

    await page.getByText("Serre Secrète User1").click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);
    const detailUrl = page.url();

    await logout(page);

    await registerUser(page, user2);

    await page.goto(detailUrl, { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: "Serre Secrète User1" }),
    ).not.toBeVisible();
    await expect(page.getByText("Serre Secrète User1")).not.toBeVisible();
  });

  test("l'utilisateur 2 ne peut pas modifier une serre de l'utilisateur 1 via l'API", async ({ page }) => {
    const user1 = uniqueUser("iso-u1-edit");
    const user2 = uniqueUser("iso-u2-edit");

    await registerUser(page, user1);
    await createGreenhouse(page, "Serre à protéger", "Zone protégée");

    await page.getByText("Serre à protéger").click();
    const detailUrl = page.url();
    const greenhouseId = detailUrl.split("/").pop();

    await logout(page);
    await registerUser(page, user2);

    const apiUrl = `http://127.0.0.1:8100/api/greenhouses/${greenhouseId}/`;
    const response = await page.request.patch(apiUrl, {
      data: { name: "Serre Piratée", location: "Hack" },
      headers: { "Content-Type": "application/json" },
    });

    expect([401, 403, 404]).toContain(response.status());
  });

  test("l'utilisateur 2 ne peut pas supprimer une serre de l'utilisateur 1", async ({ page }) => {
    const user1 = uniqueUser("iso-u1-del");
    const user2 = uniqueUser("iso-u2-del");

    await registerUser(page, user1);
    await createGreenhouse(page, "Serre à ne pas perdre", "Zone sûre");

    await page.getByText("Serre à ne pas perdre").click();
    const detailUrl = page.url();
    const greenhouseId = detailUrl.split("/").pop();

    await logout(page);
    await registerUser(page, user2);

    const apiUrl = `http://127.0.0.1:8100/api/greenhouses/${greenhouseId}/`;
    const response = await page.request.delete(apiUrl);
    expect([401, 403, 404]).toContain(response.status());

    await logout(page);
    await login(page, user1.username, user1.password);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Serre à ne pas perdre")).toBeVisible();
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();
  });

  test("deux utilisateurs peuvent avoir des serres avec le même nom", async ({ page }) => {
    const user1 = uniqueUser("same-name-1");
    const user2 = uniqueUser("same-name-2");

    await registerUser(page, user1);
    await createGreenhouse(page, "Serre Commune", "Lieu A");

    await logout(page);
    await registerUser(page, user2);
    await createGreenhouse(page, "Serre Commune", "Lieu B");

    await expect(page.getByText("1 serre enregistrée")).toBeVisible();
    await expect(page.getByText("Serre Commune")).toBeVisible();

    await logout(page);
    await login(page, user1.username, user1.password);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();
    await expect(page.getByText("Serre Commune")).toBeVisible();
  });
});

test.describe("Isolation des sessions", () => {
  test("un nouvel onglet avec la même session donne accès au dashboard", async ({ page, context }) => {
    const user = await register(page, "multi-tab");

    const newPage = await context.newPage();
    await newPage.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(
      newPage.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
    await newPage.close();
  });

  test("déconnexion dans un onglet n'affecte pas l'autre onglet immédiatement", async ({ page, context }) => {
    const user = await register(page, "tab-logout");

    const page2 = await context.newPage();
    await page2.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(
      page2.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();

    await logout(page);

    await page2.reload();
    await expect(page2).toHaveURL(/\/login/);
    await page2.close();
  });
});
