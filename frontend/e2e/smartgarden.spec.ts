import { expect, test, type Page } from "@playwright/test";
import { readdir, readFile } from "node:fs/promises";
import PostalMime from "postal-mime";

const emailDirectory = "/tmp/smartgarden-playwright-emails";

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

test("redirige un visiteur non authentifié vers la connexion", async ({ page }) => {
  await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });

  await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard%2Fserres$/);
  await expect(
    page.getByRole("heading", { name: "Connexion" }),
  ).toBeVisible();
});

test("inscription, restauration de session et déconnexion", async ({ page }) => {
  const user = await register(page, "session");

  await page.reload();
  await expect(
    page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Menu utilisateur" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();

  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard$/);

  await page.getByLabel("Nom d'utilisateur").fill(user.username);
  await page.getByLabel("Mot de passe").fill(user.password);
  await page.getByRole("button", { name: "Se connecter" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
  ).toBeVisible();
});

test("affiche une erreur pour des identifiants invalides", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Nom d'utilisateur").fill("unknown-user");
  await page.getByLabel("Mot de passe").fill("wrong-password");
  await page.getByRole("button", { name: "Se connecter" }).click();

  await expect(page.getByText(/No active account found|detail/)).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("réinitialise le mot de passe depuis le lien reçu par email", async ({
  page,
}) => {
  const user = await register(page, "password-reset");
  const newPassword = "NewStrongTestPass456!";

  await page.getByRole("button", { name: "Menu utilisateur" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();

  await expect(
    page.getByRole("heading", { name: "Email envoyé !" }),
  ).toBeVisible();

  let resetUrl: string | undefined;
  await expect
    .poll(async () => {
      const files = await readdir(emailDirectory);

      for (const file of files) {
        const content = await readFile(`${emailDirectory}/${file}`, "utf8");
        if (!content.includes(user.email)) continue;

        const email = await PostalMime.parse(content);
        const body = `${email.text ?? ""}\n${email.html ?? ""}`;
        const match = body.match(
          /http:\/\/127\.0\.0\.1:3100\/reset-password\?token=[A-Za-z0-9]+/,
        );
        if (match) {
          resetUrl = match[0];
          return true;
        }
      }

      return false;
    })
    .toBe(true);

  await page.goto(resetUrl!);
  await page.getByLabel("Nouveau mot de passe").fill(newPassword);
  await page.getByLabel("Confirmer le mot de passe").fill(newPassword);
  await page
    .getByRole("button", { name: "Réinitialiser le mot de passe" })
    .click();

  await expect(
    page.getByRole("heading", { name: "Mot de passe réinitialisé !" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.getByLabel("Nom d'utilisateur").fill(user.username);
  await page.getByLabel("Mot de passe").fill(newPassword);
  await page.getByRole("button", { name: "Se connecter" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
  ).toBeVisible();
});

test("crée, modifie, consulte et supprime une serre", async ({ page }) => {
  await register(page, "greenhouse");
  await page.goto("/dashboard/serres");

  await expect(
    page.getByRole("heading", { name: "Mes Serres" }),
  ).toBeVisible();
  await expect(page.getByText("Aucune serre")).toBeVisible();

  await page.getByRole("button", { name: "Créer une serre" }).click();
  await page.getByLabel("Nom de la serre").fill("Serre Playwright");
  await page.getByLabel("Localisation").fill("Zone E2E");
  await page.getByLabel("Description (optionnel)").fill(
    "Créée automatiquement par Playwright",
  );
  await page.getByRole("button", { name: "Créer", exact: true }).click();

  const greenhouseCard = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Serre Playwright" });
  await expect(greenhouseCard).toBeVisible();

  await greenhouseCard.getByTitle("Modifier").click();
  await page.getByLabel("Nom de la serre").fill("Serre Playwright modifiée");
  await page.getByLabel("Localisation").fill("Zone E2E nord");
  await page.getByRole("button", { name: "Enregistrer" }).click();

  const updatedCard = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Serre Playwright modifiée" });
  await expect(updatedCard).toContainText("Zone E2E nord");

  await updatedCard.getByText("Serre Playwright modifiée").click();
  await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);
  await expect(
    page.getByRole("heading", { name: "Serre Playwright modifiée" }),
  ).toBeVisible();
  await expect(page.getByText(/^SG-[A-F0-9]{8}$/)).toBeVisible();
  await expect(
    page.getByText("Connectez des capteurs à cette serre"),
  ).toBeVisible();

  await page.goto("/dashboard/serres");
  const cardToDelete = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Serre Playwright modifiée" });
  await cardToDelete.getByTitle("Supprimer").click();
  await cardToDelete.getByTitle("Confirmer la suppression").click();

  await expect(cardToDelete).toHaveCount(0);
  await expect(page.getByText("Aucune serre")).toBeVisible();
});
