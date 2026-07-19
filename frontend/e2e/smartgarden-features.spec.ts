import { expect, test, type Page } from "@playwright/test";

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

test.describe("Page d'accueil", () => {
  test("affiche le hero, les stats et les fonctionnalités", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: /Transformez Votre Serre/ }),
    ).toBeVisible();

    const stats = ["40%", "99.9%", "24/7", "500+"];
    for (const stat of stats) {
      await expect(page.getByText(stat)).toBeVisible();
    }

    await expect(
      page.getByRole("heading", { name: "Contrôle Climatique" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Irrigation Intelligente" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Analytics Avancé" }),
    ).toBeVisible();
  });

  test("affiche les boutons de navigation et le footer", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("link", { name: "Connexion" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Commencer gratuitement" }),
    ).toBeVisible();

    await expect(
      page.getByRole("link", { name: "Essai gratuit" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Se connecter" }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "Pourquoi choisir SmartGarden ?" }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "Prêt à transformer vos cultures ?" }),
    ).toBeVisible();

    await expect(
      page.getByText("Mentions légales"),
    ).toBeVisible();
    await expect(
      page.getByText("© 2026 SmartGarden"),
    ).toBeVisible();
  });
});

test.describe("Page de connexion", () => {
  test("affiche tous les éléments du formulaire", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: "Connexion" }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Nom d'utilisateur"),
    ).toBeVisible();
    await expect(
      page.getByLabel("Mot de passe"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Se connecter" }),
    ).toBeVisible();

    await expect(
      page.getByLabel("Se souvenir de moi"),
    ).toBeVisible();

    await expect(
      page.getByRole("link", { name: "Mot de passe oublié ?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Créer un compte" }),
    ).toBeVisible();
  });

  test("affiche les boutons de connexion sociale", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("button", { name: "Google" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "GitHub" }),
    ).toBeVisible();
  });

  test("affiche/masque le mot de passe", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    const passwordInput = page.getByLabel("Mot de passe");
    await passwordInput.fill("monMotDePasse");

    await expect(passwordInput).toHaveAttribute("type", "password");

    await page.locator("button").filter({ has: page.locator(".lucide-eye") }).click();

    await expect(passwordInput).toHaveAttribute("type", "text");

    await page.locator("button").filter({ has: page.locator(".lucide-eye-off") }).click();

    await expect(passwordInput).toHaveAttribute("type", "password");
  });
});

test.describe("Inscription", () => {
  test("affiche une erreur pour mots de passe non concordants", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("test@example.com");
    await page.getByLabel("Nom d'utilisateur").fill("testuser");
    await page.getByLabel("Mot de passe", { exact: true }).fill("StrongPass123!");
    await page.getByLabel("Confirmer le mot de passe").fill("DifferentPass456!");
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(
      page.getByText("Les mots de passe ne correspondent pas"),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("affiche une erreur pour mot de passe trop court", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("test@example.com");
    await page.getByLabel("Nom d'utilisateur").fill("testuser");
    await page.getByLabel("Mot de passe", { exact: true }).fill("Short1!");
    await page.getByLabel("Confirmer le mot de passe").fill("Short1!");
    await page.evaluate(() => {
      document.querySelector("#password")?.removeAttribute("minlength");
    });
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(
      page.getByText("Le mot de passe doit contenir au moins 8 caractères"),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("affiche une erreur pour nom d'utilisateur déjà pris", async ({ page }) => {
    const user = await register(page, "duplicate");

    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill(`other-${user.email}`);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();

    await expect(
      page.getByText(/already exists|déjà pris|unique/i),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("affiche/masque les mots de passe", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    const passwordInput = page.getByLabel("Mot de passe", { exact: true });
    const confirmInput = page.getByLabel("Confirmer le mot de passe");

    await passwordInput.fill("test");
    await confirmInput.fill("test");

    const eyeButtons = page.locator("button").filter({ has: page.locator(".lucide-eye") });

    await eyeButtons.first().click();
    await expect(passwordInput).toHaveAttribute("type", "text");
    await expect(confirmInput).toHaveAttribute("type", "password");

    await eyeButtons.last().click();
    await expect(confirmInput).toHaveAttribute("type", "text");
  });
});

test.describe("Mot de passe oublié", () => {
  test("affiche une erreur pour email inconnu", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await page.getByLabel("Email").fill("inconnu@example.com");
    await page.getByRole("button", { name: "Envoyer le lien" }).click();

    await expect(
      page.locator(".bg-error-container"),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/forgot-password$/);
  });

  test("affiche un lien vers la connexion", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("link", { name: "Se connecter" }),
    ).toBeVisible();
  });
});

test.describe("Réinitialisation du mot de passe", () => {
  test("affiche une erreur pour token manquant", async ({ page }) => {
    await page.goto("/reset-password", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: "Lien invalide" }),
    ).toBeVisible();
    await expect(
      page.getByText("Ce lien de réinitialisation est invalide ou a expiré"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Demander un nouveau lien" }),
    ).toBeVisible();
  });
});

test.describe("Tableau de bord", () => {
  test("affiche les statistiques, graphiques et alertes", async ({ page }) => {
    const user = await register(page, "dashboard");

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
    await expect(
      page.getByText("Voici l'état de votre jardin aujourd'hui."),
    ).toBeVisible();

    const statTitle = page.locator("p.text-sm.text-muted-foreground");
    await expect(statTitle.filter({ hasText: "Température moyenne" })).toBeVisible();
    await expect(statTitle.filter({ hasText: /^Humidité$/ }).first()).toBeVisible();
    await expect(statTitle.filter({ hasText: "Humidité du sol" })).toBeVisible();
    await expect(statTitle.filter({ hasText: "Luminosité" })).toBeVisible();

    await expect(page.getByText("22.4 °C")).toBeVisible();
    await expect(page.getByText("68 %")).toBeVisible();
    await expect(page.getByText("42 %")).toBeVisible();
    await expect(page.getByText("1 240 lux")).toBeVisible();

    await expect(
      page.getByText("Alertes récentes"),
    ).toBeVisible();
    await expect(
      page.getByText("Activité récente"),
    ).toBeVisible();
  });
});

test.describe("Navigation dashboard", () => {
  test("affiche les liens de la sidebar", async ({ page }) => {
    await register(page, "nav");

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("link", { name: "Dashboard" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Serres" }),
    ).toBeVisible();
  });

  test("navigation vers la liste des serres", async ({ page }) => {
    await register(page, "nav-serres");

    await page.getByRole("link", { name: "Serres" }).click();

    await expect(page).toHaveURL(/\/dashboard\/serres$/);
    await expect(
      page.getByRole("heading", { name: "Mes Serres" }),
    ).toBeVisible();
  });

  test("le menu utilisateur affiche l'email et la déconnexion", async ({ page }) => {
    const user = await register(page, "usermenu");

    await page.getByRole("button", { name: "Menu utilisateur" }).click();

    await expect(
      page.getByText(user.email),
    ).toBeVisible();
    await expect(
      page.locator("header").getByRole("link", { name: "Dashboard" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Déconnexion" }),
    ).toBeVisible();
  });
});

test.describe("Page d'accueil - Navigation", () => {
  test("le lien Connexion mène à la page de login", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Connexion" }).first().click();
    await expect(page).toHaveURL("/login");
    await expect(
      page.getByRole("heading", { name: "Connexion" }),
    ).toBeVisible();
  });

  test("le lien Commencer gratuitement mène à l'inscription", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Commencer gratuitement" }).click();
    await expect(page).toHaveURL("/register");
    await expect(
      page.getByRole("heading", { name: "Créer un compte" }),
    ).toBeVisible();
  });

  test("le lien Essai gratuit mène à l'inscription", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Essai gratuit" }).click();
    await expect(page).toHaveURL("/register");
    await expect(
      page.getByRole("heading", { name: "Créer un compte" }),
    ).toBeVisible();
  });
});

test.describe("Pages publiques - Navigation entre pages", () => {
  test("le lien Créer un compte (login) mène à l'inscription", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Créer un compte" }).click();
    await expect(page).toHaveURL("/register");
    await expect(
      page.getByRole("heading", { name: "Créer un compte" }),
    ).toBeVisible();
  });

  test("le lien Mot de passe oublié mène à la page correspondante", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Mot de passe oublié ?" }).click();
    await expect(page).toHaveURL("/forgot-password");
    await expect(
      page.getByRole("heading", { name: "Mot de passe oublié" }),
    ).toBeVisible();
  });

  test("le lien Se connecter (register) mène à la page de login", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Se connecter" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("le lien Se connecter (forgot password) mène à la page de login", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Se connecter" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("le lien Créer un compte (reset password) mène à l'inscription", async ({ page }) => {
    await page.goto("/reset-password?token=test123", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Créer un compte" }).click();
    await expect(page).toHaveURL("/register");
  });
});

test.describe("Login avec redirect", () => {
  test("redirige vers le tableau de bord après reconnexion", async ({ page }) => {
    const user = uniqueUser("login-redirect");
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
    await page.getByLabel("Confirmer le mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole("button", { name: "Menu utilisateur" }).click();
    await page.getByRole("button", { name: "Déconnexion" }).click();

    await page.goto("/dashboard");
    await page.waitForURL(/\/login/);

    await page.getByLabel("Nom d'utilisateur").fill(user.username);
    await page.getByLabel("Mot de passe").fill(user.password);
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: `Bonjour, ${user.username}` }),
    ).toBeVisible();
  });
});

test.describe("Tableau de bord - Contenu", () => {
  test("affiche les alertes récentes avec leurs messages", async ({ page }) => {
    await register(page, "alerts-content");
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("Humidité basse")).toBeVisible();
    await expect(page.getByText("Température élevée")).toBeVisible();
    await expect(page.getByText("Capteur hors ligne")).toBeVisible();
    await expect(page.getByText("Système OK")).toBeVisible();
  });

  test("affiche les graphiques hebdomadaires", async ({ page }) => {
    await register(page, "charts-weekly");
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("Température").first()).toBeVisible();
    await expect(page.getByText("Humidité").first()).toBeVisible();

    for (const jour of ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]) {
      await expect(page.getByText(jour).first()).toBeVisible();
    }
  });

  test("affiche l'activité récente avec les timestamps", async ({ page }) => {
    await register(page, "recent-activity");
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("Il y a 30 min")).toBeVisible();
    await expect(page.getByText("Il y a 1h")).toBeVisible();
    await expect(page.getByText("Il y a 2h")).toBeVisible();
    await expect(page.getByText("Il y a 3h")).toBeVisible();
  });
});

test.describe("Navigation dashboard - Éléments", () => {
  test("le lien Dashboard a la classe active sur la page dashboard", async ({ page }) => {
    await register(page, "active-state");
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

  test("affiche la cloche de notification avec le badge 3", async ({ page }) => {
    await register(page, "notif-bell");
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("button", { name: "Notifications" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Notifications" }).locator("span")
    ).toHaveText("3");
  });
});
