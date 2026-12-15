import { expect, test } from "@playwright/test";

test.describe("English locale content", () => {
  test.use({ locale: "en-US" });

  test("recipes detail chrome and body are English", async ({ page }) => {
    await page.goto("/recipes/recipe-jujube-goji-tea");
    await expect(
      page.getByRole("heading", { name: /jujube goji tea/i })
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: /^steps$/i })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /^benefits$/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /back to recipes/i })
    ).toBeVisible();
    await expect(page.getByText("功效")).toHaveCount(0);
    await expect(page.getByText(/返回/)).toHaveCount(0);
    await expect(page.getByText(/Rinse the jujube/i)).toBeVisible();
  });

  test("release notes body is English", async ({ page }) => {
    await page.goto("/release-notes/1.0.0");
    await expect(page.getByText(/First stable release/i)).toBeVisible();
    await expect(page.getByText(/首次正式版/)).toHaveCount(0);
  });

  test("dictionary virtual toggle shows loading status", async ({ page }) => {
    await page.goto("/catalog-search/dictionary");
    await expect(page.getByTestId("virtual-toggle")).toBeVisible();
    await page.getByTestId("virtual-toggle").click();
    await expect(
      page
        .getByTestId("dictionary-loading")
        .or(page.getByTestId("naive-scroll"))
    ).toBeVisible({ timeout: 15_000 });
  });
});
