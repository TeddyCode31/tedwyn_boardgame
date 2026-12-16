import { expect, test } from "@playwright/test";

test.describe("Tournament journey", () => {
  test("create a tournament, start a match and record the winner", async ({ page }) => {
    const tournamentName = `Test e2e ${Date.now()}`;

    await page.goto("/tournaments/new");

    await page.getByLabel("Tournament name").fill(tournamentName);
    await page.getByLabel("Player 2 name").fill("Emmalyn");

    await page.getByRole("button", { name: "Start the tournament" }).click();

    await expect(page).toHaveURL(/\/tournaments\/[0-9a-f-]{36}$/, {
      timeout: 30_000,
    });
    await expect(
      page.getByRole("heading", { level: 1, name: tournamentName }),
    ).toBeVisible();

    // The test game (Harmonies) is in the collection through the e2e seed.
    await page.getByLabel("Match game").click();
    await page.getByRole("option", { name: /Harmonies/ }).click();

    await expect(page.getByText("Match settings")).toBeVisible();
    await page.getByRole("button", { name: "Start the match" }).click();

    await expect(page.getByText("Who won?")).toBeVisible({ timeout: 15_000 });

    await page
      .getByRole("button", { name: /Tedwyn/ })
      .last()
      .click();

    await expect(page.getByText("Win recorded.")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Who won?")).toHaveCount(0);

    // The standings must count one win for Tedwyn.
    const standings = page.locator("table").first();
    const row = standings.getByRole("row", { name: /Tedwyn/ });
    await expect(row.getByRole("cell").nth(2)).toHaveText("1");
  });
});
