import { expect, test } from "@playwright/test";

const WAIT = "domcontentloaded";

test.describe("guest vs demo sign-in boundary hint", () => {
  test("unauthenticated home shows hint before typing", async ({ page }) => {
    await page.goto("/", { waitUntil: WAIT });
    const hint = page.getByTestId("guest-catalog-ai-boundary-hint");
    await expect(hint).toBeVisible({ timeout: 15_000 });
    await expect(hint).toContainText(/demo sign-in|示範登入/i);
    await expect(page.getByTestId("guest-boundary-demo-login")).toBeVisible();
  });

  test("unauthenticated catalog search shows hint on load", async ({
    page,
  }) => {
    await page.goto("/catalog-search?scope=public&pack=metalcraft-studio", {
      waitUntil: WAIT,
    });
    await expect(
      page.getByTestId("guest-catalog-ai-boundary-hint")
    ).toBeVisible({ timeout: 15_000 });
  });
});
