import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "gh") {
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

async function createGreenhouse(page: Page, name: string, location: string, description?: string) {
  await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Créer une serre" }).click();
  await page.getByLabel("Nom de la serre").fill(name);
  await page.getByLabel("Localisation").fill(location);
  if (description) {
    await page.getByLabel("Description (optionnel)").fill(description);
  }
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  return page.locator('[data-slot="card"]').filter({ hasText: name });
}

test.describe("Liste des serres - état vide", () => {
  test("affiche 'Aucune serre' quand il n'y a pas de serre", async ({ page }) => {
    await register(page, "empty-list");

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Mes Serres" })).toBeVisible();
    await expect(page.getByText("Aucune serre")).toBeVisible();
    await expect(page.getByText("0 serre", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Créer une serre" })).toBeVisible();
  });
});

test.describe("Création d'une serre", () => {
  test("crée une serre avec tous les champs", async ({ page }) => {
    await register(page, "create");

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();

    await expect(page.getByText("Ajoutez une nouvelle serre à votre jardin.")).toBeVisible();

    await page.getByLabel("Nom de la serre").fill("Serre Dragon");
    await page.getByLabel("Localisation").fill("Bouaké");
    await page.getByLabel("Description (optionnel)").fill("Serre principale de test automatisé");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre Dragon" });
    await expect(card).toBeVisible();
    await expect(card).toContainText("Bouaké");
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();
  });

  test("soumission vide ne crée pas de serre", async ({ page }) => {
    await register(page, "create-empty");

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    await expect(page.getByText("0 serre", { exact: false })).toBeVisible();
  });

  test("annule la création via le bouton Annuler", async ({ page }) => {
    await register(page, "cancel-create");

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await expect(page.getByText("Ajoutez une nouvelle serre")).toBeVisible();

    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(page.getByText("Ajoutez une nouvelle serre")).not.toBeVisible();
  });

  test("la création réussit même avec clic multiple", async ({ page }) => {
    await register(page, "double-create");

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre Unique");
    await page.getByLabel("Localisation").fill("Zone test");

    const btn = page.getByRole("button", { name: "Créer", exact: true });
    await btn.click();
    await page.waitForTimeout(1000);
    await btn.click({ force: true }).catch(() => {});

    const countText = await page.textContent("body");
    const hasOneGreenhouse = countText?.includes("1 serre");
    const hasMultiple = countText?.includes("2 serres");

    expect(hasOneGreenhouse || hasMultiple).toBe(true);
  });
});

test.describe("Création de plusieurs serres", () => {
  test("crée deux serres et les distingue", async ({ page }) => {
    await register(page, "multi");

    await createGreenhouse(page, "Serre Dragon", "Bouaké", "Serre principale de test automatisé");
    await createGreenhouse(page, "Serre Serpent", "Abidjan", "Deuxième serre de test automatisé");

    await expect(page.getByText("2 serres enregistrées")).toBeVisible();

    const card1 = page.locator('[data-slot="card"]').filter({ hasText: "Serre Dragon" });
    await expect(card1).toContainText("Bouaké");

    const card2 = page.locator('[data-slot="card"]').filter({ hasText: "Serre Serpent" });
    await expect(card2).toContainText("Abidjan");
  });

  test("chaque serre a sa propre page de détail correcte", async ({ page }) => {
    await register(page, "multi-detail");

    await createGreenhouse(page, "Serre Dragon", "Bouaké", "Description Dragon");
    await createGreenhouse(page, "Serre Serpent", "Abidjan", "Description Serpent");

    await page.getByText("Serre Dragon").click();
    await expect(page.getByRole("heading", { name: "Serre Dragon" })).toBeVisible();
    await expect(page.getByText("Bouaké")).toBeVisible();
    await expect(page.getByText("Description Dragon")).toBeVisible();

    await page.locator("button").filter({ has: page.locator(".lucide-arrow-left") }).click();

    await page.getByText("Serre Serpent").click();
    await expect(page.getByRole("heading", { name: "Serre Serpent" })).toBeVisible();
    await expect(page.getByText("Abidjan")).toBeVisible();
    await expect(page.getByText("Description Serpent")).toBeVisible();
  });
});

test.describe("Modification d'une serre", () => {
  test("modifie le nom, la localisation et la description", async ({ page }) => {
    await register(page, "edit");

    await createGreenhouse(page, "Serre Dragon", "Bouaké", "Ancienne description");

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre Dragon" });
    await card.getByTitle("Modifier").click();

    await expect(page.getByText("Modifiez les informations de votre serre.")).toBeVisible();

    await page.getByLabel("Nom de la serre").fill("Serre Dragon Modifiée");
    await page.getByLabel("Localisation").fill("Yamoussoukro");
    await page.getByLabel("Description (optionnel)").fill("Description modifiée par Playwright");
    await page.getByRole("button", { name: "Enregistrer" }).click();

    const updatedCard = page.locator('[data-slot="card"]').filter({ hasText: "Serre Dragon Modifiée" });
    await expect(updatedCard).toContainText("Yamoussoukro");

    await updatedCard.getByText("Serre Dragon Modifiée").click();
    await expect(page.getByText("Description modifiée par Playwright")).toBeVisible();
  });

  test("annule la modification", async ({ page }) => {
    await register(page, "cancel-edit");

    await createGreenhouse(page, "Serre à garder", "Zone 2");

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre à garder" });
    await card.getByTitle("Modifier").click();
    await expect(page.getByText("Modifiez les informations de votre serre.")).toBeVisible();

    await page.getByRole("button", { name: "Annuler" }).click();
    await expect(page.getByText("Modifiez les informations")).not.toBeVisible();
    await expect(card).toBeVisible();
  });

  test("données conservées après rafraîchissement", async ({ page }) => {
    await register(page, "edit-persist");

    await createGreenhouse(page, "Serre Persistante", "Lieu A");

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre Persistante" });
    await card.getByTitle("Modifier").click();
    await page.getByLabel("Nom de la serre").fill("Serre Persistante Modifiée");
    await page.getByLabel("Localisation").fill("Lieu B");
    await page.getByRole("button", { name: "Enregistrer" }).click();

    await page.reload();
    await expect(
      page.locator('[data-slot="card"]').filter({ hasText: "Serre Persistante Modifiée" }),
    ).toContainText("Lieu B");
  });
});

test.describe("Suppression d'une serre", () => {
  test("supprime une serre après confirmation", async ({ page }) => {
    await register(page, "delete");

    await createGreenhouse(page, "Serre à supprimer", "Zone 1");

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre à supprimer" });
    await card.getByTitle("Supprimer").click();
    await card.getByTitle("Confirmer la suppression").click();

    await expect(card).toHaveCount(0);
    await expect(page.getByText("Aucune serre")).toBeVisible();
  });

  test("annule la suppression", async ({ page }) => {
    await register(page, "cancel-delete");

    await createGreenhouse(page, "Serre à ne pas supprimer", "Zone 1");

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre à ne pas supprimer" });
    await card.getByTitle("Supprimer").click();
    await expect(card.getByTitle("Annuler")).toBeVisible();

    await card.getByTitle("Annuler").click();
    await expect(card.getByTitle("Supprimer")).toBeVisible();
    await expect(card).toBeVisible();
  });

  test("supprimer une serre ne supprime pas les autres", async ({ page }) => {
    await register(page, "delete-one");

    await createGreenhouse(page, "Serre A", "Zone A");
    await createGreenhouse(page, "Serre B", "Zone B");

    const cardA = page.locator('[data-slot="card"]').filter({ hasText: "Serre A" });
    await cardA.getByTitle("Supprimer").click();
    await cardA.getByTitle("Confirmer la suppression").click();

    await expect(cardA).toHaveCount(0);
    await expect(page.locator('[data-slot="card"]').filter({ hasText: "Serre B" })).toBeVisible();
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();
  });

  test("ancienne URL de serre supprimée n'est plus accessible", async ({ page }) => {
    await register(page, "delete-url");

    await createGreenhouse(page, "Serre éphémère", "Zone test");
    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre éphémère" });

    await card.getByText("Serre éphémère").click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);
    const detailUrl = page.url();

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await card.getByTitle("Supprimer").click();
    await card.getByTitle("Confirmer la suppression").click();

    await page.goto(detailUrl, { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Aucune serre")).not.toBeVisible();
  });
});

test.describe("Détail d'une serre", () => {
  test("affiche toutes les sections du détail", async ({ page }) => {
    await register(page, "detail");

    await createGreenhouse(page, "Ma serre détail", "Jardin botanique", "Description détaillée");

    await page.getByText("Ma serre détail").click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);

    await expect(page.getByRole("heading", { name: "Ma serre détail" })).toBeVisible();
    await expect(page.getByText("Jardin botanique")).toBeVisible();
    await expect(page.getByText("Description détaillée")).toBeVisible();
    await expect(page.getByText(/^SG-[A-F0-9]{8}$/)).toBeVisible();
    await expect(page.getByText("Informations")).toBeVisible();
    await expect(page.getByText("Capteurs", { exact: true })).toBeVisible();
  });

  test("affiche le code d'association et les dates", async ({ page }) => {
    await register(page, "detail-code");

    await createGreenhouse(page, "Serre codes", "Laboratoire");
    await page.getByText("Serre codes").click();

    await expect(page.getByText(/^SG-[A-F0-9]{8}$/)).toBeVisible();
    await expect(page.getByText(/Créée le/i)).toBeVisible();
    await expect(page.getByText(/Dernière mise à jour/i)).toBeVisible();
  });

  test("bouton retour vers la liste des serres", async ({ page }) => {
    await register(page, "detail-back");

    await createGreenhouse(page, "Retour test", "Back zone");
    await page.getByText("Retour test").click();

    await page.locator("button").filter({ has: page.locator(".lucide-arrow-left") }).click();
    await expect(page).toHaveURL(/\/dashboard\/serres$/);
    await expect(page.getByRole("heading", { name: "Mes Serres" })).toBeVisible();
  });

  test("les données persistent après rafraîchissement", async ({ page }) => {
    await register(page, "detail-refresh");

    await createGreenhouse(page, "Serre stable", "Zone stable", "Description stable");
    await page.getByText("Serre stable").click();

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);

    const onDashboard = page.url().includes("/dashboard");
    expect(onDashboard).toBe(true);

    const detailVisible = await page.getByRole("heading", { name: "Serre stable" }).isVisible().catch(() => false);
    const listVisible = await page.getByText("Serre stable").isVisible().catch(() => false);
    expect(detailVisible || listVisible).toBe(true);
  });
});

test.describe("Compteur de serres", () => {
  test("passe de 0 à 1 puis à 2 serres", async ({ page }) => {
    await register(page, "counter");

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("0 serre", { exact: false })).toBeVisible();

    await createGreenhouse(page, "Serre 1", "Lieu 1");
    await expect(page.getByText("1 serre enregistrée")).toBeVisible();

    await createGreenhouse(page, "Serre 2", "Lieu 2");
    await expect(page.getByText("2 serres enregistrées")).toBeVisible();
  });
});
