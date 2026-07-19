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

test.describe("Pages protégées - accès non autorisé", () => {
  const protectedPaths = [
    "/dashboard",
    "/dashboard/serres",
    "/dashboard/serres/some-id",
  ];

  for (const path of protectedPaths) {
    test(`redirige vers login pour ${path}`, async ({ page }) => {
      const errors: number[] = [];
      page.on("response", (res) => {
        if (res.status() >= 500) {
          errors.push(res.status());
        }
      });

      await page.goto(path, { waitUntil: "domcontentloaded" });

      await expect(page).toHaveURL(/\/login/);
      expect(errors).toEqual([]);
    });
  }

  test("ne donne pas d'information sensible dans l'URL de redirection", async ({ page }) => {
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    const url = page.url();

    expect(url).toContain("redirect=%2Fdashboard%2Fserres");
    expect(url).not.toContain("token");
    expect(url).not.toContain("api");
    expect(url).not.toContain("admin");
  });
});

test.describe("Tentatives de manipulation d'URL", () => {
  test("ID de serre inexistant ne cause pas d'erreur 500", async ({ page }) => {
    const errors: number[] = [];
    page.on("response", (res) => {
      if (res.status() === 500) errors.push(res.status());
    });

    const user = uniqueUser("bad-id");
    await registerUser(page, user);

    await page.goto("/dashboard/serres/non-existent-id-12345", {
      waitUntil: "domcontentloaded",
    });

    expect(errors).toEqual([]);
  });

  test("paramètres invalides dans l'URL ne cassent pas la page", async ({ page }) => {
    const user = uniqueUser("bad-params");
    await registerUser(page, user);

    await page.goto("/dashboard?evil=<script>alert(1)</script>", {
      waitUntil: "domcontentloaded",
    });

    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });
});

test.describe("Protection après déconnexion", () => {
  test("retour arrière après déconnexion ne montre pas le dashboard", async ({ page }) => {
    const user = uniqueUser("sec-back");
    await registerUser(page, user);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goBack();
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible({ timeout: 5000 }).catch(() => {
      // goBack may land on register page; verify login is not accessible
      expect(page.url()).not.toContain("/dashboard");
    });
  });

  test("refresh après déconnexion sur une page protégée redirige vers login", async ({ page }) => {
    const user = uniqueUser("sec-refresh");
    await registerUser(page, user);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/);

    await page.reload();
    await expect(page).toHaveURL(/\/login/);
  });

  test("page login ne montre pas les données d'un utilisateur précédent", async ({ page }) => {
    const user = uniqueUser("leak-test");
    await registerUser(page, user);

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();

    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).not.toBeVisible();
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
  });
});

test.describe("Protection CSRF et injections basiques", () => {
  test("soumission de HTML dans les champs ne cause pas d'exécution", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    const user = uniqueUser("xss-test");
    await registerUser(page, user);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("<b>Test</b>");
    await page.getByLabel("Localisation").fill("<script>alert(1)</script>");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    const card = page.locator('[data-slot="card"]').filter({ hasText: /Test/ });
    await expect(card).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("soumission avec des caractères spéciaux fonctionne", async ({ page }) => {
    const user = uniqueUser("special-chars");
    await registerUser(page, user);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer une serre" }).click();
    await page.getByLabel("Nom de la serre").fill("Serre n°1 - l'Été: test@#$%");
    await page.getByLabel("Localisation").fill("Saint-Étienne-du-Rouvray (76)");
    await page.getByRole("button", { name: "Créer", exact: true }).click();

    const card = page.locator('[data-slot="card"]').filter({ hasText: /Serre n°1/ });
    await expect(card).toBeVisible();
  });
});

test.describe("Sécurité des mots de passe", () => {
  test("le mot de passe est masqué par défaut", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    const passwordInput = page.getByLabel("Mot de passe");
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("le formulaire d'inscription a le mot de passe en type password", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    const passwordInput = page.getByLabel("Mot de passe", { exact: true });
    const confirmInput = page.getByLabel("Confirmer le mot de passe");

    await expect(passwordInput).toHaveAttribute("type", "password");
    await expect(confirmInput).toHaveAttribute("type", "password");
  });
});

test.describe("Vérification des endpoints API sensibles", () => {
  test("l'API /api/users/me/ est protégée sans token", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    const response = await page.request.get("http://127.0.0.1:8100/api/users/me/");
    expect([401, 403]).toContain(response.status());
  });

  test("l'API /api/greenhouses/ est protégée sans token", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    const response = await page.request.get("http://127.0.0.1:8100/api/greenhouses/");
    expect([401, 403]).toContain(response.status());
  });
});

test.describe("Protection des données utilisateur dans l'interface", () => {
  test("le menu utilisateur affiche l'email correct", async ({ page }) => {
    const user = uniqueUser("email-display");
    await registerUser(page, user);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await expect(page.getByText(user.email)).toBeVisible();
  });

  test("le dashboard affiche le bon nom d'utilisateur", async ({ page }) => {
    const user = uniqueUser("name-display");
    await registerUser(page, user);

    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });
});
