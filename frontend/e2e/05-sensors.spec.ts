import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "sensor") {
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

async function createGreenhouse(page: Page, name: string, location: string) {
  await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Créer une serre" }).click();
  await page.getByLabel("Nom de la serre").fill(name);
  await page.getByLabel("Localisation").fill(location);
  await page.getByRole("button", { name: "Créer", exact: true }).click();
}

test.describe("Capteurs sur la page détail d'une serre", () => {
  test("affiche les 4 types de capteurs en attente de données", async ({ page }) => {
    await register(page, "sensors-view");
    await createGreenhouse(page, "Serre capteurs", "Zone test");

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
    await expect(page.getByText("Aucun capteur connecté")).toBeVisible();

    for (const header of ["Nom", "Type", "Statut", "Dernière lecture"]) {
      await expect(page.getByText(header)).toBeVisible();
    }
  });

  test("l'application reste stable après rafraîchissement", async ({ page }) => {
    await register(page, "sensor-refresh");
    await createGreenhouse(page, "Serre refresh capteurs", "Zone refresh");

    await page.getByText("Serre refresh capteurs").click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2000);

    const onDashboard = page.url().includes("/dashboard");
    expect(onDashboard).toBe(true);

    const headingVisible = await page.getByRole("heading", { name: "Serre refresh capteurs" }).isVisible().catch(() => false);
    const listVisible = await page.getByText("Serre refresh capteurs").isVisible().catch(() => false);

    expect(headingVisible || listVisible).toBe(true);
  });
});

test.describe("Capteurs - association à la bonne serre", () => {
  test("les capteurs affichés correspondent à la serre consultée", async ({ page }) => {
    await register(page, "multi-sensor");

    await createGreenhouse(page, "Serre Alpha", "Zone A");
    await page.getByText("Serre Alpha").click();
    await expect(page.getByText("--°C")).toBeVisible();

    await page.locator("button").filter({ has: page.locator(".lucide-arrow-left") }).click();

    await createGreenhouse(page, "Serre Beta", "Zone B");
    await page.getByText("Serre Beta").click();
    await expect(page.getByText("--°C")).toBeVisible();

    await expect(page.getByRole("heading", { name: "Serre Beta" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Serre Alpha" })).not.toBeVisible();
  });
});

test.describe("Données environnementales (dashboard)", () => {
  test("affiche les données mockées du dashboard", async ({ page }) => {
    await register(page, "env-data");

    await expect(page.getByText("22.4 °C")).toBeVisible();
    await expect(page.getByText("68 %")).toBeVisible();
    await expect(page.getByText("42 %")).toBeVisible();
    await expect(page.getByText("1 240 lux")).toBeVisible();
  });

  test("les données restent après rafraîchissement", async ({ page }) => {
    await register(page, "env-refresh");

    await page.reload();
    await expect(page.getByText("22.4 °C")).toBeVisible();
    await expect(page.getByText("68 %")).toBeVisible();
  });

  test("affiche les tendances des statistiques", async ({ page }) => {
    await register(page, "env-trends");

    await expect(page.getByText("2.5%")).toBeVisible();
    await expect(page.getByText("5.1%")).toBeVisible();
    await expect(page.getByText("8.3%")).toBeVisible();
    await expect(page.getByText("12.7%")).toBeVisible();
  });
});

test.describe("Lecture unique des capteurs - interface", () => {
  test("les sections Informations et Capteurs sont présentes sur chaque serre", async ({ page }) => {
    await register(page, "sections");

    await createGreenhouse(page, "Serre sections", "Test");
    await page.getByText("Serre sections").click();

    await expect(page.getByText("Informations")).toBeVisible();
    await expect(page.getByText("Capteurs", { exact: true })).toBeVisible();
    await expect(page.getByText(/Code d'association/)).toBeVisible();
    await expect(page.getByText(/^SG-/)).toBeVisible();
  });
});

test.describe("Page de détection des limites - pas de crash avec données manquantes", () => {
  test("les valeurs -- ne causent pas d'erreur console", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await register(page, "no-crash-sensor");
    await createGreenhouse(page, "Sans données", "Nulle part");

    await page.getByText("Sans données").click();
    await page.waitForTimeout(500);

    const criticals = errors.filter(
      (e) => !e.includes("favicon") && !e.includes("ERR_BLOCKED_BY_CLIENT") && !e.includes("Failed to load resource"),
    );
    if (criticals.length > 0) {
      console.log("Erreurs avec valeurs --:", criticals);
    }
    expect(criticals).toEqual([]);
  });
});
