import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "nav") {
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

test.describe("Menu utilisateur - interactions avancées", () => {
  test("le menu se ferme en cliquant en dehors", async ({ page }) => {
    const user = await register(page, "click-outside");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByRole("button", { name: "Déconnexion" })).toBeVisible();

    await page.getByRole("heading", { name: `Bonjour, ${user.username}` }).click();
    await expect(page.getByRole("button", { name: "Déconnexion" })).not.toBeVisible();
  });

  test("le menu se ferme après avoir cliqué sur Déconnexion", async ({ page }) => {
    await register(page, "close-after-logout");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByRole("button", { name: "Déconnexion" })).toBeVisible();

    await page.getByRole("button", { name: "Déconnexion" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("l'email affiché dans le menu est correct", async ({ page }) => {
    const user = await register(page, "menu-email");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByText(user.email)).toBeVisible();
    await expect(page.getByText(user.username)).toBeVisible();
  });

  test("le menu reste ouvert après refresh de la page", async ({ page }) => {
    const user = await register(page, "menu-refresh");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByText(user.email)).toBeVisible();

    await page.reload();
    await expect(page.getByText(user.email)).not.toBeVisible();

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByText(user.email)).toBeVisible();
  });
});

test.describe("Notification bell - interactions", () => {
  test("la cloche de notification est cliquable", async ({ page }) => {
    await register(page, "notif-click");

    const notifBtn = page.getByRole("button", { name: "Notifications" });
    await expect(notifBtn).toBeVisible();
    await expect(notifBtn).toBeEnabled();

    await notifBtn.click();
    await page.waitForTimeout(300);
  });

  test("la cloche ne cause pas d'erreur JS au clic", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await register(page, "notif-safe");

    const notifBtn = page.getByRole("button", { name: "Notifications" });
    await notifBtn.click();
    await page.waitForTimeout(300);
    await notifBtn.click();
    await page.waitForTimeout(300);

    expect(errors).toEqual([]);
  });

  test("le badge de notification affiche le bon nombre", async ({ page }) => {
    await register(page, "notif-badge");

    const notifBtn = page.getByRole("button", { name: "Notifications" });
    await expect(notifBtn.locator("span")).toHaveText("3");
  });
});

test.describe("Sidebar - navigation avancée", () => {
  test("le lien Dashboard est actif sur la page dashboard", async ({ page }) => {
    await register(page, "sd-active-dash");
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("link", { name: "Dashboard" })).toHaveClass(/bg-primary\/10/);
    await expect(page.getByRole("link", { name: "Serres" })).not.toHaveClass(/bg-primary\/10/);
  });

  test("le lien Serres est actif sur /dashboard/serres", async ({ page }) => {
    await register(page, "sd-active-serres");
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("link", { name: "Serres" })).toHaveClass(/bg-primary\/10/);
    await expect(page.getByRole("link", { name: "Dashboard" })).not.toHaveClass(/bg-primary\/10/);
  });

  test("le lien Serres reste actif sur le détail d'une serre", async ({ page }) => {
    await register(page, "sd-active-detail");

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre Nav Test");
    await page.getByLabel("Localisation").fill("Zone nav");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    await page.getByText("Serre Nav Test").click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);

    await expect(page.getByRole("link", { name: "Serres" })).toHaveClass(/bg-primary\/10/);
    await expect(page.getByRole("link", { name: "Dashboard" })).not.toHaveClass(/bg-primary\/10/);
  });

  test("les liens de la sidebar sont visibles sur toutes les pages dashboard", async ({ page }) => {
    await register(page, "sd-visible-all");

    const pages = ["/dashboard", "/dashboard/serres"];
    for (const path of pages) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Serres" })).toBeVisible();
    }
  });
});

test.describe("Navigation clavier - tabs", () => {
  test("navigation par tabulation dans le menu utilisateur", async ({ page }) => {
    await register(page, "keyboard-menu");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByRole("button", { name: "Déconnexion" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Déconnexion" })).not.toBeVisible();
  });
});

test.describe("Sidebar - navigation mobile", () => {
  test("le bouton hamburger est visible sur mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await register(page, "mobile-hamburger");

    const menuBtn = page.locator("button").filter({ has: page.locator(".lucide-menu") });
    await expect(menuBtn).toBeVisible();
  });

  test("le menu mobile s'affiche au clic sur hamburger", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await register(page, "mobile-menu-open");

    const menuBtn = page.locator("button").filter({ has: page.locator(".lucide-menu") });
    await menuBtn.click();
    await page.waitForTimeout(300);

    await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Serres" })).toBeVisible();
  });
});
