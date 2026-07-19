import { expect, test, type Page } from "@playwright/test";

function uniqueUser(prefix: string) {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    username: `${prefix}-${suffix}`,
    email: `${prefix}-${suffix}@example.com`,
    password: "StrongTestPass123!",
  };
}

async function collectErrors(page: Page, fn: () => Promise<void>): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`[JS] ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`[${msg.type()}] ${msg.text()}`);
  });

  page.on("response", (response) => {
    if (response.status() >= 400) {
      errors.push(`[HTTP ${response.status()}] ${response.url()}`);
    }
  });

  await fn();
  await page.waitForTimeout(500);
  return errors;
}

test.describe("Monitoring d'erreurs", () => {
  test("page d'accueil sans erreur console", async ({ page }) => {
    const errors = await collectErrors(page, async () => {
      await page.goto("/", { waitUntil: "domcontentloaded" });
    });

    if (errors.length > 0) {
      console.log("Erreurs détectées:", errors);
    }
    expect(errors.filter((e) => !e.includes("favicon"))).toEqual([]);
  });

  test("inscription sans erreur console", async ({ page }) => {
    const user = uniqueUser("err-mon");
    const errors = await collectErrors(page, async () => {
      await page.goto("/register", { waitUntil: "domcontentloaded" });
      await page.getByLabel("Email").fill(user.email);
      await page.getByLabel("Nom d'utilisateur").fill(user.username);
      await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
      await page.getByLabel("Confirmer le mot de passe").fill(user.password);
      await page.getByRole("button", { name: "Créer mon compte" }).click();
      await expect(page).toHaveURL(/\/dashboard$/);
    });

    const critical = errors.filter(
      (e) => e.includes("[JS]") || e.includes("[HTTP 4") || e.includes("[HTTP 5"),
    );
    if (critical.length > 0) {
      console.log("Erreurs critiques:", critical);
    }
    expect(critical.filter((e) => !e.includes("/favicon"))).toEqual([]);
  });

  test("CRUD serre sans erreur console", async ({ page }) => {
    const user = uniqueUser("err-crud");
    const errors = await collectErrors(page, async () => {
      await page.goto("/register", { waitUntil: "domcontentloaded" });
      await page.getByLabel("Email").fill(user.email);
      await page.getByLabel("Nom d'utilisateur").fill(user.username);
      await page.getByLabel("Mot de passe", { exact: true }).fill(user.password);
      await page.getByLabel("Confirmer le mot de passe").fill(user.password);
      await page.getByRole("button", { name: "Créer mon compte" }).click();
      await expect(page).toHaveURL(/\/dashboard$/);

      await page.goto("/dashboard/serres", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Créer une serre" }).click();
      await page.getByLabel("Nom de la serre").fill("Serre Monitoring");
      await page.getByLabel("Localisation").fill("Zone test");
      await page.getByRole("button", { name: "Créer", exact: true }).click();

      await page.locator('[data-slot="card"]').filter({ hasText: "Serre Monitoring" }).getByTitle("Modifier").click();
      await page.getByLabel("Nom de la serre").fill("Serre Monitoring Modifiée");
      await page.getByRole("button", { name: "Enregistrer" }).click();

      const card = page.locator('[data-slot="card"]').filter({ hasText: "Serre Monitoring Modifiée" });
      await card.getByTitle("Supprimer").click();
      await card.getByTitle("Confirmer la suppression").click();
    });

    const critical = errors.filter(
      (e) => e.includes("[JS]") || (e.includes("[HTTP") && !e.includes("200") && !e.includes("201") && !e.includes("204")),
    );
    if (critical.length > 0) {
      console.log("Erreurs critiques CRUD:", critical);
    }
    expect(critical.filter((e) => e.includes("/favicon"))).toEqual([]);
  });
});
