import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function registerUser(page: Page, user: { username: string; email: string; password: string }) {
  await page.goto("/register", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Nom d'utilisateur").fill(user.username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
  await page.getByLabel("Confirmer le mot de passe").fill(user.password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("Qualité UX - Messages et feedback", () => {
  test("message de succès après inscription (redirection vers dashboard)", async ({ page }) => {
    const user = uniqueUser("ux-success");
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
  });

  test("message d'erreur compréhensible pour identifiants incorrects", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Nom d'utilisateur").fill("inconnu");
    await page.getByLabel("Mot de passe").fill("mauvais");
    await page.getByRole("button", { name: "Se connecter" }).click();

    const error = page.locator("[class*='bg-destructive']");
    await expect(error).toBeVisible();
    const errorText = await error.textContent();
    expect(errorText).toBeTruthy();
    expect(errorText!.length).toBeGreaterThan(5);
  });

  test("message d'erreur pour email déjà utilisé", async ({ page }) => {
    const user = uniqueUser("ux-dup-email");
    await registerUser(page, user);

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(`new-${user.username}`);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    const error = page.locator("[class*='bg-destructive']");
    await expect(error).toBeVisible();
  });

  test("message d'erreur pour nom d'utilisateur déjà pris", async ({ page }) => {
    const user = uniqueUser("ux-dup-user");
    await registerUser(page, user);

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(`other-${user.email}`);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    const error = page.locator("[class*='bg-destructive']");
    await expect(error).toBeVisible();
  });

  test("message cohérent pour l'état vide des serres", async ({ page }) => {
    const user = uniqueUser("ux-empty");
    await registerUser(page, user);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Aucune serre")).toBeVisible();
    await expect(page.getByText("0 serre", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Créer une serre" })).toBeVisible();
  });
});

test.describe("Qualité UX - Navigation et labels", () => {
  test("tous les boutons ont un nom accessible", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const buttons = page.getByRole("button");
    const count = await buttons.count();

    for (let i = 0; i < count; i++) {
      const name = await buttons.nth(i).getAttribute("aria-label");
      const text = await buttons.nth(i).textContent();
      const hasAccessibleName = name || (text && text.trim().length > 0);
      expect(hasAccessibleName).toBeTruthy();
    }
  });

  test("tous les champs de formulaire ont un label associé", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    const inputs = page.locator("input");
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const input = inputs.nth(i);
      const labelId = await input.getAttribute("aria-labelledby");
      const ariaLabel = await input.getAttribute("aria-label");
      const inputId = await input.getAttribute("id");
      const hasLabel = labelId || ariaLabel;
      const hasForLabel = inputId
        ? await page.locator(`label[for="${inputId}"]`).count() > 0
        : false;
      expect(hasLabel || hasForLabel).toBeTruthy();
    }
  });
});

test.describe("Qualité UX - Messages de confirmation", () => {
  test("suppression demande confirmation", async ({ page }) => {
    const user = uniqueUser("ux-confirm-del");
    await registerUser(page, user);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre à supprimer");
    await page.getByLabel("Localisation").fill("Zone test");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre à supprimer" });
    await card.getByTitle("Supprimer").click();

    await expect(card.getByTitle("Confirmer la suppression")).toBeVisible();
    await expect(card.getByTitle("Annuler")).toBeVisible();
  });

  test("la modification annulée ne change pas les données", async ({ page }) => {
    const user = uniqueUser("ux-cancel-edit");
    await registerUser(page, user);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Nom Original");
    await page.getByLabel("Localisation").fill("Lieu Original");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    const card = page.locator('[data-slot="card"]').filter({ hasText: "Nom Original" });
    await card.getByTitle("Modifier").click();
    await page.getByLabel("Nom de la serre").fill("Nom Modifié");
    await page.getByRole("button", { name: "Annuler" }).click();

    await expect(card).toContainText("Nom Original");
  });
});

test.describe("Accessibilité basique - Navigation clavier", () => {
  test("le focus est visible sur les éléments interactifs", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await page.keyboard.press("Tab");
    const focusedEl1 = page.locator(":focus");
    await expect(focusedEl1).toBeVisible();

    await page.keyboard.press("Tab");
    const focusedEl2 = page.locator(":focus");
    await expect(focusedEl2).toBeVisible();
  });

  test("Tab permet de naviguer entre les champs du formulaire de connexion", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(50);
    }

    const focused = page.locator(":focus");
    const focusedExists = await focused.count();
    expect(focusedExists).toBeGreaterThan(0);
  });

  test("le formulaire d'inscription peut être navigué au clavier", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    const inputs = page.locator("input");
    const count = await inputs.count();
    expect(count).toBeGreaterThanOrEqual(4);

    for (let i = 0; i < Math.min(count, 5); i++) {
      await page.keyboard.press("Tab");
      await page.waitForTimeout(50);
    }

    const focused = page.locator(":focus");
    await expect(focused).toBeVisible();
  });
});

test.describe("Accessibilité - Rôles ARIA", () => {
  test("les boutons et liens sont présents sur la page", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);

    const buttons = page.locator("button");
    const links = page.getByRole("link");
    const buttonCount = await buttons.count();
    const linkCount = await links.count();

    expect(buttonCount + linkCount).toBeGreaterThan(0);
  });

  test("les liens utilisent le rôle link", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const links = page.getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
  });
});

test.describe("Qualité UX - Cohérence des textes", () => {
  test("les en-têtes sont cohérents entre les pages", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Créer un compte" })).toBeVisible();

    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Mot de passe oublié" })).toBeVisible();
  });

  test("les boutons ont des textes clairs et cohérents", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "Créer mon compte" })).toBeVisible();
  });
});

test.describe("Qualité UX - Retour arrière et rafraîchissement", () => {
  test("retour arrière depuis le détail d'une serre revient à la liste", async ({ page }) => {
    const user = uniqueUser("ux-back");
    await registerUser(page, user);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre back test");
    await page.getByLabel("Localisation").fill("Zone back");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    await page.getByText("Serre back test").click();
    await expect(page).toHaveURL(/\/dashboard\/serres\/[0-9a-f-]+$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard\/serres$/);
  });

  test("retour arrière depuis le dashboard vers serres ne casse pas", async ({ page }) => {
    const user = uniqueUser("ux-back-nav");
    await registerUser(page, user);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Mes Serres" })).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard\/serres$/);
  });
});
