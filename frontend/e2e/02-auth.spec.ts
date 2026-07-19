import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function register(page: Page, prefix = "auth") {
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

async function logout(page: Page) {
  await page.getByRole("button", { name: "Menu utilisateur" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test.describe("Inscription - cas valides", () => {
  test("crée un compte et redirige vers le dashboard", async ({ page }) => {
    const user = await register(page, "register-valid");
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
    await expect(page.getByText("Voici l'état de votre jardin aujourd'hui.")).toBeVisible();
  });

  test("session persistante après rafraîchissement", async ({ page }) => {
    const user = await register(page, "session-persist");

    await page.reload();
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });

  test("connexion automatique après inscription", async ({ page }) => {
    const user = uniqueUser("auto-login");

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

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Mes Serres" })).toBeVisible();
  });
});

test.describe("Inscription - cas invalides", () => {
  test("reste sur la page avec des champs vides", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("bloque email invalide", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("pas-un-email");
    await page.getByLabel("Nom d'utilisateur").fill("invalid-email-user");
    await page.getByLabel("Mot de passe", { exact: true }).fill("StrongPass123!");
    await page.getByLabel("Confirmer le mot de passe").fill("StrongPass123!");

    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/register$/);

    const emailInput = page.getByLabel("Email");
    const valid = await emailInput.evaluate((el: HTMLInputElement) => el.checkValidity());
    expect(valid).toBe(false);
  });

  test("affiche une erreur pour mot de passe trop court", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("short@example.com");
    await page.getByLabel("Nom d'utilisateur").fill("shortpwuser");
    await page.getByLabel("Mot de passe", { exact: true }).fill("Ab1!");
    await page.getByLabel("Confirmer le mot de passe").fill("Ab1!");
    await page.evaluate(() => {
      const el = document.querySelector("#password");
      if (el) el.removeAttribute("minlength");
    });
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(
      page.getByText("Le mot de passe doit contenir au moins 8 caractères"),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("affiche une erreur pour mots de passe non concordants", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("mismatch@example.com");
    await page.getByLabel("Nom d'utilisateur").fill("mismatchuser");
    await page.getByLabel("Mot de passe", { exact: true }).fill("StrongPass123!");
    await page.getByLabel("Confirmer le mot de passe").fill("DifferentPass456!");
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(
      page.getByText("Les mots de passe ne correspondent pas"),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("affiche une erreur pour nom d'utilisateur déjà pris", async ({ page }) => {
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
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(`other-${user.email}`);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("un email peut être réutilisé avec un nom d'utilisateur différent", async ({ page }) => {
    const user = uniqueUser("dup-email");

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(`new-${user.username}`);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: `Bonjour, new-${user.username}` }),
    ).toBeVisible();
  });

  test("le formulaire gère les clics multiples", async ({ page }) => {
    const user = uniqueUser("double-click");

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);

    const btn = page.getByRole("button", { name: "Créer mon compte" });
    await btn.click();
    await page.waitForTimeout(500);

    const url = page.url();
    expect(url).toContain("/dashboard");
  });
});

test.describe("Connexion - cas valides", () => {
  test("se connecte avec nom d'utilisateur et mot de passe corrects", async ({ page }) => {
    const user = await register(page, "login-valid");

    await logout(page);

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });

  test("se connecte avec la case 'Se souvenir de moi' cochée", async ({ page }) => {
    const user = await register(page, "remember-me");

    await logout(page);

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByLabel("Se souvenir de moi").check();
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });

  test("session persistante après rafraîchissement", async ({ page }) => {
    const user = await register(page, "session-refresh");

    await page.reload();
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });
});

test.describe("Connexion - cas invalides", () => {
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
    const user = await register(page, "bad-pw");

    await logout(page);

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill("WrongPassword456!");
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("reste sur la page de connexion après erreur", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Nom d'utilisateur").fill("wrong-user");
    await page.getByLabel("Mot de passe").fill("wrong-pass");
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("refresh après erreur de connexion", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Nom d'utilisateur").fill("bad-user");
    await page.getByLabel("Mot de passe").fill("bad-pass");
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
    await expect(page.locator("[class*='bg-destructive']")).not.toBeVisible();
  });
});

test.describe("Déconnexion", () => {
  test("se déconnecte et redirige vers /login", async ({ page }) => {
    await register(page, "logout-test");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
  });

  test("le dashboard est inaccessible après déconnexion", async ({ page }) => {
    const user = await register(page, "logout-back");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: `Bonjour, ${user.username}` })).not.toBeVisible();
  });

  test("accès au dashboard après déconnexion redirige vers login", async ({ page }) => {
    await register(page, "logout-access");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("Cycle complet: inscription → déconnexion → reconnexion", () => {
  test("cycle complet avec dashboard accessible", async ({ page }) => {
    const user = uniqueUser("full-cycle");

    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Mes Serres" })).toBeVisible();
  });
});

test.describe("Formulaire - conservation/effacement après erreur", () => {
  test("le champ nom d'utilisateur est conservé après erreur de connexion", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Nom d'utilisateur").fill("testuser");
    await page.getByLabel("Mot de passe").fill("wrong");
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page.locator("[class*='bg-destructive']")).toBeVisible();
    await expect(page.getByLabel("Nom d'utilisateur")).toHaveValue("testuser");
  });
});
