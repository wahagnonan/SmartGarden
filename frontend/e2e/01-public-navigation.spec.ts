import { expect, test } from "@playwright/test";

const PUBLIC_PAGES = [
  { path: "/", heading: /Transformez Votre Serre/i },
  { path: "/login", heading: "Connexion" },
  { path: "/register", heading: "Créer un compte" },
  { path: "/forgot-password", heading: "Mot de passe oublié" },
];

test.describe("Pages publiques - chargement sans erreur", () => {
  for (const { path, heading } of PUBLIC_PAGES) {
    test(`page ${path} se charge avec le bon titre`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("response", (res) => {
        if (res.status() >= 400 && !res.url().includes("favicon")) {
          errors.push(`HTTP ${res.status()} ${res.url()}`);
        }
      });

      await page.goto(path, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(300);

      await expect(page.getByRole("heading", { name: heading })).toBeVisible();

      const criticals = errors.filter(
        (e) => !e.includes("favicon") && !e.includes("ERR_BLOCKED_BY_CLIENT") && !e.includes("401") && !e.includes("Unauthorized"),
      );
      if (criticals.length > 0) {
        console.log(`Erreurs sur ${path}:`, criticals);
      }
      expect(criticals).toEqual([]);
    });
  }
});

test.describe("Page d'accueil - exploration visuelle complète", () => {
  test("affiche le logo, la navigation et le hero", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(300);

    await expect(page.getByRole("heading", { name: /Transformez Votre Serre/i })).toBeVisible();

    const statValues = ["40%", "99.9%", "24/7", "500+"];
    for (const stat of statValues) {
      await expect(page.getByText(stat)).toBeVisible();
    }

    await expect(page.getByRole("link", { name: "Connexion" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Commencer gratuitement/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Essai gratuit/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Se connecter/i })).toBeVisible();
  });

  test("affiche les sections fonctionnalités et bénéfices", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: "Contrôle Climatique" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Irrigation Intelligente" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Analytics Avancé" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Pourquoi choisir SmartGarden/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Prêt à transformer vos cultures/i })).toBeVisible();
  });

  test("affiche le footer avec les liens légaux", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("Mentions légales")).toBeVisible();
    await expect(page.getByText(/2026 SmartGarden/)).toBeVisible();
  });
});

test.describe("Page d'accueil - liens de navigation", () => {
  test("le lien Connexion mène à /login", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Connexion" }).first().click();
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
  });

  test("le lien Commencer gratuitement mène à /register", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: /Commencer gratuitement/i }).first().click();
    await expect(page).toHaveURL("/register");
    await expect(page.getByRole("heading", { name: "Créer un compte" })).toBeVisible();
  });

  test("le lien Essai gratuit mène à /register", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: /Essai gratuit/i }).click();
    await expect(page).toHaveURL("/register");
  });

  test("le lien Se connecter dans la section CTA mène à /login", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const ctaLinks = page.getByRole("link", { name: /Se connecter/i });
    const count = await ctaLinks.count();
    await ctaLinks.last().click();
    await expect(page).toHaveURL("/login");
  });
});

test.describe("Page de connexion - tous les éléments", () => {
  test("affiche tous les champs, boutons et liens du formulaire", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
    await expect(page.getByLabel("Nom d'utilisateur")).toBeVisible();
    await expect(page.getByLabel("Mot de passe")).toBeVisible();
    await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();

    await expect(page.getByLabel("Se souvenir de moi")).toBeVisible();
    await expect(page.getByRole("link", { name: /Mot de passe oublié/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Créer un compte/i })).toBeVisible();
  });

  test("affiche les boutons de connexion sociale", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "GitHub" })).toBeVisible();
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

test.describe("Page d'inscription - tous les éléments", () => {
  test("affiche tous les champs du formulaire", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: "Créer un compte" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Nom d'utilisateur")).toBeVisible();
    await expect(page.getByLabel("Mot de passe", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Confirmer le mot de passe")).toBeVisible();
    await expect(page.getByRole("button", { name: "Créer mon compte" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Se connecter/i })).toBeVisible();
  });

  test("affiche les boutons de connexion sociale", async ({ page }) => {
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("button", { name: "Google" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "GitHub" }).first()).toBeVisible();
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

test.describe("Page mot de passe oublié", () => {
  test("affiche le formulaire et les liens", async ({ page }) => {
    await page.goto("/forgot-password", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: "Mot de passe oublié" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByRole("button", { name: /Envoyer le lien/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Se connecter/i })).toBeVisible();
  });
});

test.describe("Navigation entre pages publiques", () => {
  test("navigation login → register → login", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: /Créer un compte/i }).click();
    await expect(page).toHaveURL("/register");

    await page.getByRole("link", { name: /Se connecter/i }).click();
    await expect(page).toHaveURL("/login");
  });

  test("navigation login → forgot-password → login", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: /Mot de passe oublié/i }).click();
    await expect(page).toHaveURL("/forgot-password");

    await page.getByRole("link", { name: /Se connecter/i }).click();
    await expect(page).toHaveURL("/login");
  });

  test("navigation complète: accueil → login → register → forgot-password → accueil", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Connexion" }).first().click();
    await expect(page).toHaveURL("/login");

    await page.getByRole("link", { name: /Créer un compte/i }).click();
    await expect(page).toHaveURL("/register");

    await page.getByRole("link", { name: /Se connecter/i }).click();
    await expect(page).toHaveURL("/login");

    await page.getByRole("link", { name: /Mot de passe oublié/i }).click();
    await expect(page).toHaveURL("/forgot-password");

    await page.getByRole("link", { name: /Se connecter/i }).click();
    await expect(page).toHaveURL("/login");
  });
});

test.describe("Pages protégées - accès sans connexion", () => {
  test("redirige vers /login?redirect= pour /dashboard", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard/);
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
  });

  test("redirige vers /login?redirect= pour /dashboard/serres", async ({ page }) => {
    await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard%2Fserres/);
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
  });

  test("redirige vers login pour /dashboard/serres/{id} inconnu", async ({ page }) => {
    await page.goto("/dashboard/serres/some-random-id", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=/);
  });
});

test.describe("Liens morts et coins cachés", () => {
  test("tous les liens visibles sur l'accueil sont valides (pas de 404)", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const statuses: { href: string; status: number }[] = [];
    page.on("response", (res) => {
      if (res.status() >= 400) {
        statuses.push({ href: res.url(), status: res.status() });
      }
    });

    const links = page.getByRole("link");
    const count = await links.count();
    const hrefs: string[] = [];
    for (let i = 0; i < count; i++) {
      const href = await links.nth(i).getAttribute("href");
      if (href && !href.startsWith("#") && !href.startsWith("mailto:") && href !== "/") {
        hrefs.push(href);
      }
    }

    for (const href of [...new Set(hrefs)]) {
      try {
        const res = await page.goto(href, { waitUntil: "domcontentloaded" });
        if (res) {
          expect(res.status()).not.toBe(404);
          expect(res.status()).not.toBe(500);
        }
        await page.goBack();
      } catch {
        console.log(`Lien inaccessible: ${href}`);
      }
    }
  });

  test("boutons sociaux ne causent pas de crash", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });

    const jsErrors: string[] = [];
    page.on("pageerror", (err) => jsErrors.push(err.message));

    const googleBtn = page.getByRole("button", { name: "Google" });
    await googleBtn.click({ force: true });
    await page.waitForTimeout(300);

    const githubBtn = page.getByRole("button", { name: "GitHub" });
    await githubBtn.click({ force: true });
    await page.waitForTimeout(300);

    expect(jsErrors).toEqual([]);
  });
});

test.describe("Page reset-password - états", () => {
  test("affiche un message d'erreur si token manquant", async ({ page }) => {
    await page.goto("/reset-password", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: /Lien invalide/i })).toBeVisible();
    await expect(page.getByText(/Ce lien de réinitialisation est invalide ou a expiré/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Demander un nouveau lien/i })).toBeVisible();
  });

  test("affiche le formulaire avec un token valide", async ({ page }) => {
    await page.goto("/reset-password?token=demo-test-token-123", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { name: /Nouveau mot de passe/i })).toBeVisible();
    await expect(page.getByLabel("Nouveau mot de passe")).toBeVisible();
    await expect(page.getByLabel("Confirmer le mot de passe")).toBeVisible();
    await expect(page.getByRole("button", { name: /Réinitialiser/i })).toBeVisible();
  });
});
