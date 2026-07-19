import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "dash") {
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

test.describe("Dashboard - contenu et éléments", () => {
  test("affiche le message de bienvenue avec le nom d'utilisateur", async ({ page }) => {
    const user = await register(page, "welcome");

    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
    await expect(page.getByText("Voici l'état de votre jardin aujourd'hui.")).toBeVisible();
  });

  test("affiche les 4 cartes de statistiques", async ({ page }) => {
    await register(page, "stats");

    const statTitles = page.locator("p.text-sm.text-muted-foreground");
    await expect(statTitles.filter({ hasText: "Température moyenne" })).toBeVisible();
    await expect(statTitles.filter({ hasText: /^Humidité$/ }).first()).toBeVisible();
    await expect(statTitles.filter({ hasText: "Humidité du sol" })).toBeVisible();
    await expect(statTitles.filter({ hasText: "Luminosité" })).toBeVisible();

    await expect(page.getByText("22.4 °C")).toBeVisible();
    await expect(page.getByText("68 %")).toBeVisible();
    await expect(page.getByText("42 %")).toBeVisible();
    await expect(page.getByText("1 240 lux")).toBeVisible();
  });

  test("affiche les alertes récentes", async ({ page }) => {
    await register(page, "alerts");

    await expect(page.getByText("Alertes récentes")).toBeVisible();
    await expect(page.getByText("Humidité basse")).toBeVisible();
    await expect(page.getByText("Température élevée")).toBeVisible();
    await expect(page.getByText("Capteur hors ligne")).toBeVisible();
    await expect(page.getByText("Système OK")).toBeVisible();
  });

  test("affiche les graphiques hebdomadaires", async ({ page }) => {
    await register(page, "charts");

    await expect(page.getByText("Température").first()).toBeVisible();
    await expect(page.getByText("Humidité").first()).toBeVisible();

    for (const jour of ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]) {
      await expect(page.getByText(jour).first()).toBeVisible();
    }
  });

  test("affiche l'activité récente", async ({ page }) => {
    await register(page, "activity");

    await expect(page.getByText("Activité récente")).toBeVisible();
    await expect(page.getByText("Il y a 30 min")).toBeVisible();
    await expect(page.getByText("Il y a 1h")).toBeVisible();
    await expect(page.getByText("Il y a 2h")).toBeVisible();
    await expect(page.getByText("Il y a 3h")).toBeVisible();
  });
});

test.describe("Dashboard - navigation et sidebar", () => {
  test("affiche les liens de la sidebar", async ({ page }) => {
    await register(page, "sidebar");

    await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Serres" })).toBeVisible();
  });

  test("le lien Dashboard a la classe active", async ({ page }) => {
    await register(page, "active-dash");
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("link", { name: "Dashboard" }),
    ).toHaveClass(/bg-primary\/10/);
  });

  test("le lien Serres a la classe active sur la page serres", async ({ page }) => {
    await register(page, "active-serres");
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("link", { name: "Serres" }),
    ).toHaveClass(/bg-primary\/10/);
  });

  test("navigation vers la liste des serres depuis le dashboard", async ({ page }) => {
    await register(page, "nav-serres");

    await page.getByRole("link", { name: "Serres" }).click();
    await expect(page).toHaveURL(/\/dashboard\/serres$/);
    await expect(page.getByRole("heading", { name: "Mes Serres" })).toBeVisible();
  });

  test("navigation vers le dashboard depuis la liste des serres", async ({ page }) => {
    await register(page, "nav-dash-back");

    await page.getByRole("link", { name: "Serres" }).click();
    await expect(page).toHaveURL(/\/dashboard\/serres$/);

    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});

test.describe("Dashboard - menu utilisateur", () => {
  test("affiche l'email et le bouton déconnexion dans le menu", async ({ page }) => {
    const user = await register(page, "usermenu");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();

    await expect(page.getByText(user.email)).toBeVisible();
    await expect(page.getByRole("button", { name: "Déconnexion" })).toBeVisible();
  });

  test("le menu utilisateur affiche les options au clic", async ({ page }) => {
    await register(page, "menu-close");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByRole("button", { name: "Déconnexion" })).toBeVisible();

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByRole("button", { name: "Déconnexion" })).not.toBeVisible();
  });
});

test.describe("Dashboard - notification bell", () => {
  test("affiche la cloche de notification avec le badge", async ({ page }) => {
    await register(page, "notif");

    const notifBtn = page.getByRole("button", { name: "Notifications" });
    await expect(notifBtn).toBeVisible();

    const badge = notifBtn.locator("span");
    await expect(badge).toHaveText("3");
  });
});

test.describe("Dashboard - comportement après actions", () => {
  test("le dashboard reste accessible après rafraîchissement", async ({ page }) => {
    const user = await register(page, "dash-refresh");

    await page.reload();
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });

  test("retour arrière après navigation vers serres revient au dashboard", async ({ page }) => {
    await register(page, "dash-back");

    await page.getByRole("link", { name: "Serres" }).click();
    await expect(page).toHaveURL(/\/dashboard\/serres$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByText("Voici l'état de votre jardin aujourd'hui."),
    ).toBeVisible();
  });
});
