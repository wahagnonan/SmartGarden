import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "e2e") {
  const user = uniqueUser(prefix);

  await page.goto("/register", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Nom d'utilisateur").fill(user.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
  await page.getByLabel("Confirmer le mot de passe").fill(user.password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
  ).toBeVisible();

  return user;
}

async function createGreenhouse(page: Page, name: string, location: string) {
  await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Créer une serre" }).click();
  await page.getByLabel("Nom de la serre").fill(name);
  await page.getByLabel("Localisation").fill(location);
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  return page.locator('[data-slot="card"]').filter({ hasText: name });
}

test.describe("Liste des serres", () => {
  test("affiche le compteur de serres", async ({ page }) => {
    await register(page, "count");
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("0 serre", { exact: false })).toBeVisible();

    await createGreenhouse(page, "Serre compteur", "Zone test");
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();
  });

  test("annule la suppression d'une serre", async ({ page }) => {
    await register(page, "cancel-del");
    const card = await createGreenhouse(page, "Serre à ne pas supprimer", "Zone 1");

    await card.getByTitle("Supprimer").click();
    await expect(card.getByTitle("Annuler")).toBeVisible();

    await card.getByTitle("Annuler").click();
    await expect(card.getByTitle("Supprimer")).toBeVisible();
    await expect(card).toBeVisible();
  });

  test("annule la création d'une serre via le dialog", async ({ page }) => {
    await register(page, "cancel-create");
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "Créer une serre" }).click();
    await expect(page.getByText("Ajoutez une nouvelle serre à votre jardin.")).toBeVisible();

    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(page.getByText("Ajoutez une nouvelle serre")).not.toBeVisible();
  });

  test("annule la modification d'une serre via le dialog", async ({ page }) => {
    await register(page, "cancel-edit");
    const card = await createGreenhouse(page, "Serre à garder", "Zone 2");

    await card.getByTitle("Modifier").click();
    await expect(page.getByText("Modifiez les informations de votre serre.")).toBeVisible();

    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(page.getByText("Modifiez les informations")).not.toBeVisible();
    await expect(card).toBeVisible();
  });
});

test.describe("Détail d'une serre", () => {
  test("affiche toutes les sections du détail", async ({ page }) => {
    await register(page, "detail-all");
    await createGreenhouse(page, "Ma serre détail", "Jardin botanique");

    await page.getByText("Ma serre détail").click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);

    await expect(
      page.getByRole("heading", { name: "Ma serre détail" }),
    ).toBeVisible();
    await expect(page.getByText("Jardin botanique")).toBeVisible();
    await expect(page.getByText(/^SG-[A-F0-9]{8}$/)).toBeVisible();
    await expect(page.getByText("Informations")).toBeVisible();
    await expect(page.getByText("Capteurs", { exact: true })).toBeVisible();
  });

  test("affiche les capteurs en attente de données", async ({ page }) => {
    await register(page, "sensors");
    await createGreenhouse(page, "Serre capteurs", "Serre test");

    await page.getByText("Serre capteurs").click();

    const labels = ["Température", "Humidité", "Luminosité", "Humidité sol"];
    for (const label of labels) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }

    await expect(page.getByText("--°C")).toBeVisible();
    await expect(page.getByText("--%").first()).toBeVisible();
    await expect(page.getByText("--%").nth(1)).toBeVisible();
    await expect(page.getByText("-- lux")).toBeVisible();

    await expect(page.getByText("En attente")).toHaveCount(4);
  });

  test("affiche la table des capteurs vide", async ({ page }) => {
    await register(page, "sensor-table");
    await createGreenhouse(page, "Serre sans capteur", "ICM");

    await page.getByText("Serre sans capteur").click();

    await expect(
      page.getByText("Connectez des capteurs à cette serre pour voir les données en temps réel"),
    ).toBeVisible();
    await expect(
      page.getByText("Aucun capteur connecté"),
    ).toBeVisible();

    const headers = ["Nom", "Type", "Statut", "Dernière lecture"];
    for (const header of headers) {
      await expect(page.getByText(header)).toBeVisible();
    }
  });

  test("affiche la description facultative", async ({ page }) => {
    await register(page, "desc");
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre avec description");
    await page.getByLabel("Localisation").fill("Serre test");
    await page.getByLabel("Description (optionnel)").fill("Ma super serre intelligente");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    await page.getByText("Serre avec description").click();
    await expect(page.getByText("Ma super serre intelligente")).toBeVisible();
  });

  test("bouton retour vers la liste des serres", async ({ page }) => {
    await register(page, "back-btn");
    await createGreenhouse(page, "Retour test", "Back zone");

    await page.getByText("Retour test").click();
    await page.locator("button").filter({ has: page.locator(".lucide-arrow-left") }).click();

    await expect(page).toHaveURL(/\/dashboard\/serres$/);
    await expect(
      page.getByRole("heading", { name: "Mes Serres" }),
    ).toBeVisible();
  });
});

test.describe("Gestion de plusieurs serres", () => {
  test("affiche deux serres et les distingue", async ({ page }) => {
    await register(page, "multi");
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre Dragon");
    await page.getByLabel("Localisation").fill("Bouaké");
    await page.getByLabel("Description (optionnel)").fill("Serre principale de test automatisé");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre Serpent");
    await page.getByLabel("Localisation").fill("Abidjan");
    await page.getByLabel("Description (optionnel)").fill("Deuxième serre de test automatisé");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    await expect(page.getByText("2 serres enregistrées")).toBeVisible();

    await expect(
      page.locator('[data-slot="card"]').filter({ hasText: "Serre Dragon" })
    ).toContainText("Bouaké");
    await expect(
      page.locator('[data-slot="card"]').filter({ hasText: "Serre Serpent" })
    ).toContainText("Abidjan");

    await page.getByText("Serre Dragon").click();
    await expect(
      page.getByRole("heading", { name: "Serre Dragon" }),
    ).toBeVisible();
    await expect(page.getByText("Bouaké")).toBeVisible();
    await expect(page.getByText("Serre principale de test automatisé")).toBeVisible();

    await page.locator("button").filter({ has: page.locator(".lucide-arrow-left") }).click();
    await page.getByText("Serre Serpent").click();
    await expect(
      page.getByRole("heading", { name: "Serre Serpent" }),
    ).toBeVisible();
    await expect(page.getByText("Abidjan")).toBeVisible();
    await expect(page.getByText("Deuxième serre de test automatisé")).toBeVisible();
  });
});
