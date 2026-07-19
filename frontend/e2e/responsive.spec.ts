import { expect, test } from "@playwright/test";

const viewports = [
  { name: "Desktop", width: 1440, height: 900 },
  { name: "Laptop", width: 1366, height: 768 },
  { name: "Tablet", width: 768, height: 1024 },
  { name: "Mobile", width: 390, height: 844 },
];

const publicPages = [
  { path: "/", heading: /Transformez Votre Serre/ },
  { path: "/login", heading: "Connexion" },
  { path: "/register", heading: "Créer un compte" },
  { path: "/forgot-password", heading: "Mot de passe oublié" },
];

for (const viewport of viewports) {
  test.describe(`Viewport: ${viewport.name} (${viewport.width}x${viewport.height})`, () => {
    for (const { path, heading } of publicPages) {
      test(`page ${path} se charge sans erreur`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto(path, { waitUntil: "domcontentloaded" });

        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(err.message));
        page.on("console", (msg) => {
          if (msg.type() === "error") errors.push(msg.text());
        });

        await page.waitForTimeout(500);
        await expect(page.getByRole("heading", { name: heading })).toBeVisible();
        expect(errors).toEqual([]);
      });
    }

    test(`page login a des éléments cliquables`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/login", { waitUntil: "domcontentloaded" });

      await expect(
        page.getByLabel("Nom d'utilisateur"),
      ).toBeVisible();
      await expect(
        page.getByLabel("Mot de passe"),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Se connecter" }),
      ).toBeVisible();
    });
  });
}
