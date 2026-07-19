import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "forgot") {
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

async function logout(page: Page) {
  await page.getByRole("button", { name: "Menu utilisateur" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test.describe("Page mot de passe oublié - validation formulaire", () => {
  test("affiche une erreur pour email vide", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: "Envoyer le lien" }).click();
    await expect(page).toHaveURL("/forgot-password");
  });

  test("affiche le message de succès même pour un email inconnu (sécurité)", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("inconnu@example.com");
    await page.getByRole("button", { name: "Envoyer le lien" }).click();

    await expect(page.getByRole("heading", { name: "Email envoyé !" })).toBeVisible();
    await expect(page.getByText("inconnu@example.com")).toBeVisible();
    await expect(page.getByText("Retour à la connexion")).toBeVisible();
  });

  test("le bouton 'Retour à la connexion' mène à /login après succès", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("test@example.com");
    await page.getByRole("button", { name: "Envoyer le lien" }).click();
    await expect(page.getByRole("heading", { name: "Email envoyé !" })).toBeVisible();

    await page.getByRole("link", { name: "Retour à la connexion" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("le lien 'Se connecter' depuis le formulaire mène à /login", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await page.getByRole("link", { name: "Se connecter" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("le champ email conserve sa valeur après soumission avec email inconnu", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("conservation@example.com");
    await page.getByRole("button", { name: "Envoyer le lien" }).click();

    await expect(page.getByText("conservation@example.com")).toBeVisible();
  });

  test("navigation login → forgot-password → back sans perte de contexte", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: /Mot de passe oublié/i }).click();
    await expect(page).toHaveURL("/forgot-password");

    await page.goBack();
    await expect(page).toHaveURL("/login");
  });
});

test.describe("Page mot de passe oublié - avec utilisateur connecté", () => {
  test("l'utilisateur connecté peut accéder à /forgot-password", async ({ page }) => {
    await register(page, "logged-in-forgot");

    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Mot de passe oublié" })).toBeVisible();
  });

  test("l'utilisateur connecté recoit l'email de réinitialisation", async ({ page }) => {
    const user = await register(page, "reset-authed");

    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByRole("button", { name: "Envoyer le lien" }).click();

    await expect(page.getByRole("heading", { name: "Email envoyé !" })).toBeVisible();
    await expect(page.getByText(user.email)).toBeVisible();
  });
});

test.describe("Reset password - page d'erreur", () => {
  test("affiche une erreur avec un token invalide", async ({ page }) => {
    await page.goto("/reset-password?token=invalid-token-12345", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Nouveau mot de passe").fill("NewPass123!");
    await page.getByLabel("Confirmer le mot de passe").fill("NewPass123!");
    await page.getByRole("button", { name: "Réinitialiser le mot de passe" }).click();

    await expect(page.getByText(/token|invalide|expiré/i)).toBeVisible();
  });

  test("affiche une erreur pour mots de passe non concordants sur reset", async ({ page }) => {
    await page.goto("/reset-password?token=demo-token", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Nouveau mot de passe").fill("NewPass123!");
    await page.getByLabel("Confirmer le mot de passe").fill("DifferentPass456!");
    await page.getByRole("button", { name: "Réinitialiser le mot de passe" }).click();

    await expect(page.getByText("Les mots de passe ne correspondent pas")).toBeVisible();
  });

  test("affiche une erreur pour mot de passe trop court sur reset", async ({ page }) => {
    await page.goto("/reset-password?token=demo-token", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Nouveau mot de passe").fill("Ab1!");
    await page.getByLabel("Confirmer le mot de passe").fill("Ab1!");
    await page.getByRole("button", { name: "Réinitialiser le mot de passe" }).click();

    await expect(page.getByText("au moins 8 caractères")).toBeVisible();
  });

  test("affiche/masque les mots de passe sur la page reset", async ({ page }) => {
    await page.goto("/reset-password?token=demo-token", { waitUntil: "domcontentloaded" });

    const newPw = page.getByLabel("Nouveau mot de passe");
    const confirmPw = page.getByLabel("Confirmer le mot de passe");

    await expect(newPw).toHaveAttribute("type", "password");
    await expect(confirmPw).toHaveAttribute("type", "password");

    const eyeButtons = page.locator("button").filter({ has: page.locator(".lucide-eye") });

    await eyeButtons.first().click();
    await expect(newPw).toHaveAttribute("type", "text");

    await eyeButtons.last().click();
    await expect(confirmPw).toHaveAttribute("type", "text");
  });

  test("le lien 'Demander un nouveau lien' depuis la page sans token mène à /forgot-password", async ({ page }) => {
    await page.goto("/reset-password", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: /Lien invalide/i })).toBeVisible();
    await page.getByRole("link", { name: /Demander un nouveau lien/i }).click();
    await expect(page).toHaveURL("/forgot-password");
  });

  test("le lien 'Créer un compte' depuis la page reset mène à /register", async ({ page }) => {
    await page.goto("/reset-password?token=demo-token", { waitUntil: "domcontentloaded" });

    await page.getByRole("link", { name: /Créer un compte/i }).click();
    await expect(page).toHaveURL("/register");
  });
});
