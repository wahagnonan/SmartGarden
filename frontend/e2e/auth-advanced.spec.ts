import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

test.describe("Inscription - Validations avancées", () => {
  test("bloque la soumission avec un email invalide (validation HTML5)", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Nom d'utilisateur").fill("invalid-email-user");
    await page.getByLabel("Email").fill("pas-un-email");
    await page.getByLabel("Mot de passe", { exact: true }).fill("StrongPass123!");
    await page.getByLabel("Confirmer le mot de passe").fill("StrongPass123!");

    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(page).toHaveURL(/\/register$/);

    const emailInput = page.getByLabel("Email");
    const valid = await emailInput.evaluate((el: HTMLInputElement) => el.checkValidity());
    expect(valid).toBe(false);
  });

  test("reste sur la page avec des champs vides", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(page).toHaveURL(/\/register$/);
  });

  test("affiche une erreur pour username déjà pris", async ({ page }) => {
    const user = uniqueUser("dup-username");
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(`other-${user.email}`);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("affiche une erreur pour mot de passe trop court via soumission", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("short@example.com");
    await page.getByLabel("Nom d'utilisateur").fill("shortpwuser");
    await page.getByLabel("Mot de passe", { exact: true }).fill("Ab1!");
    await page.getByLabel("Confirmer le mot de passe").fill("Ab1!");
    await page.evaluate(() => {
      document.querySelector("#password")?.removeAttribute("minlength");
    });
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(
      page.getByText("Le mot de passe doit contenir au moins 8 caractères"),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });
});

test.describe("Connexion - Validations avancées", () => {
  test("affiche une erreur avec des champs vides", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/login$/);
  });

  test("affiche une erreur pour nom d'utilisateur inexistant", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Nom d'utilisateur").fill("user-qui-n-existe-pas");
    await page.getByLabel("Mot de passe").fill("SomePass123!");
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("affiche une erreur pour mauvais mot de passe", async ({ page }) => {
    const user = uniqueUser("bad-pw");
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill("WrongPassword456!");
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });
});
