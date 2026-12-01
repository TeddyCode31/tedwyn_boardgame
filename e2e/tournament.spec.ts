import { expect, test } from "@playwright/test";

test.describe("Parcours tournoi", () => {
  test("créer un tournoi, lancer un match et noter le vainqueur", async ({ page }) => {
    const tournamentName = `Test e2e ${Date.now()}`;

    await page.goto("/tournaments/new");

    await page.getByLabel("Nom du tournoi").fill(tournamentName);
    await page.getByLabel("Nom du joueur 2").fill("Emmalyn");

    await page.getByRole("button", { name: "Lancer le tournoi" }).click();

    await expect(page).toHaveURL(/\/tournaments\/[0-9a-f-]{36}$/, {
      timeout: 30_000,
    });
    await expect(
      page.getByRole("heading", { level: 1, name: tournamentName }),
    ).toBeVisible();

    // Le jeu de test (Harmonies) est présent dans la collection via le seed e2e.
    await page.getByLabel("Jeu du match").click();
    await page.getByRole("option", { name: /Harmonies/ }).click();

    await expect(page.getByText("Réglages du match")).toBeVisible();
    await page.getByRole("button", { name: "Lancer le match" }).click();

    await expect(page.getByText("Qui a gagné ?")).toBeVisible({ timeout: 15_000 });

    await page
      .getByRole("button", { name: /Tedwyn/ })
      .last()
      .click();

    await expect(page.getByText("Victoire enregistrée.")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Qui a gagné ?")).toHaveCount(0);

    // Le classement doit compter une victoire pour Tedwyn.
    const standings = page.locator("table").first();
    const row = standings.getByRole("row", { name: /Tedwyn/ });
    await expect(row.getByRole("cell").nth(2)).toHaveText("1");
  });
});
