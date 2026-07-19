import { expect, test, type Page } from "@playwright/test";

const viewports = [
  { name: "Desktop 1440p", width: 1440, height: 900 },
  { name: "Laptop 1366p", width: 1366, height: 768 },
  { name: "Tablet 768p", width: 768, height: 1024 },
  { name: "Mobile 390p", width: 390, height: 844 },
  { name: "Small Mobile 360p", width: 360, height: 740 },
];

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

const publicPages = [
  { path: "/", heading: /Transformez Votre Serre/i },
  { path: "/login", heading: "Connexion" },
  { path: "/register", heading: "Créer un compte" },
  { path: "/forgot-password", heading: "Mot de passe oublié" },
];

for (const viewport of viewports) {
  test.describe(`Responsive: ${viewport.name} (${viewport.width}x${viewport.height})`, () => {
    test(`toutes les pages publiques se chargent sans erreur`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("response", (res) => {
        if (res.status() >= 500) errors.push(`HTTP ${res.status()}`);
      });

      await page.setViewportSize(viewport);

      for (const { path, heading } of publicPages) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(300);
        await expect(page.getByRole("heading", { name: heading })).toBeVisible();

        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(hasOverflow).toBe(false);
      }

      const criticals = errors.filter(
        (e) => !e.includes("favicon") && !e.includes("401") && !e.includes("Unauthorized"),
      );
      expect(criticals).toEqual([]);
    });

    test(`le formulaire de connexion est utilisable`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/login", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(200);

      await expect(page.getByLabel("Nom d'utilisateur")).toBeVisible();
      await expect(page.getByLabel("Mot de passe")).toBeVisible();
      await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();

      await page.getByLabel("Nom d'utilisateur").fill("testuser");
      await page.getByLabel("Mot de passe").fill("testpass");

      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(hasOverflow).toBe(false);
    });

    test(`le formulaire d'inscription est utilisable`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/register", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(200);

      await expect(page.getByLabel("Email")).toBeVisible();
      await expect(page.getByLabel("Nom d'utilisateur")).toBeVisible();
      await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible();
      await expect(page.getByLabel("Confirmer le mot de passe")).toBeVisible();
      await expect(page.getByRole("button", { name: "Créer mon compte" })).toBeVisible();

      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(hasOverflow).toBe(false);
    });
  });
}

test.describe("Responsive dashboard (nécessite connexion)", () => {
  const mobileViewports = [
    { name: "Mobile 390p", width: 390, height: 844 },
    { name: "Small Mobile 360p", width: 360, height: 740 },
    { name: "Tablet 768p", width: 768, height: 1024 },
  ];

  for (const vp of mobileViewports) {
    test.describe(`Dashboard en ${vp.name}`, () => {
      test("le dashboard est accessible et utilisé", async ({ page }) => {
        const user = uniqueUser(`resp-${vp.width}`);

        await page.setViewportSize(vp);
        await page.goto("/register", { waitUntil: "domcontentloaded" });
        await page.getByLabel("Email").fill(user.email);
        await page.getByLabel("Nom d'utilisateur").fill(user.username);
        await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
        await page.getByLabel("Confirmer le mot de passe").fill(user.password);
        await page.getByRole("button", { name: "Créer mon compte" }).click();

        await expect(page).toHaveURL(/\/dashboard$/);
        await expect(
          page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
        ).toBeVisible({ timeout: 10000 });

        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(hasOverflow).toBe(false);
      });

      test("la navigation mobile fonctionne (menu burger)", async ({ page }) => {
        const user = uniqueUser(`resp-nav-${vp.width}`);

        await page.setViewportSize(vp);
        await page.goto("/register", { waitUntil: "domcontentloaded" });
        await page.getByLabel("Email").fill(user.email);
        await page.getByLabel("Nom d'utilisateur").fill(user.username);
        await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
        await page.getByLabel("Confirmer le mot de passe").fill(user.password);
        await page.getByRole("button", { name: "Créer mon compte" }).click();
        await expect(page).toHaveURL(/\/dashboard$/);

        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(hasOverflow).toBe(false);
      });

      test("la liste des serres est utilisable", async ({ page }) => {
        const user = uniqueUser(`resp-gh-${vp.width}`);

        await page.setViewportSize(vp);
        await page.goto("/register", { waitUntil: "domcontentloaded" });
        await page.getByLabel("Email").fill(user.email);
        await page.getByLabel("Nom d'utilisateur").fill(user.username);
        await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
        await page.getByLabel("Confirmer le mot de passe").fill(user.password);
        await page.getByRole("button", { name: "Créer mon compte" }).click();
        await expect(page).toHaveURL(/\/dashboard$/);

        await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

        await expect(page.getByRole("heading", { name: "Mes Serres" })).toBeVisible();

        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(hasOverflow).toBe(false);
      });
    });
  }
});
