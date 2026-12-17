import path from "node:path";

import { expect, test } from "@playwright/test";

/**
 * PR evidence screenshots — real Plinth public search UI (scope=public).
 * Artifacts: test-results/… and playwright-report/.
 */

const WAIT_DOM = "domcontentloaded";
const SEARCH = "/catalog-search?pack=metalcraft-studio&scope=public";

test.describe("Plinth public search screenshots", () => {
  test("925 query shows prod-mat-2 storefront link", async ({ page }) => {
    await page.goto(`${SEARCH}&q=925`, { waitUntil: WAIT_DOM });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-mat-2")
    ).toBeVisible({ timeout: 60_000 });
    await page.screenshot({
      path: path.join(
        "test-results",
        "plinth-public-search-925-prod-mat-2.png"
      ),
      fullPage: true,
    });
  });

  test("no-match shows edit query and back to market actions", async ({
    page,
  }) => {
    await page.goto(`${SEARCH}&q=zzz-no-plinth-match-xyz`, {
      waitUntil: WAIT_DOM,
    });
    await expect(page.getByTestId("plinth-public-empty-actions")).toBeVisible({
      timeout: 60_000,
    });
    await page.screenshot({
      path: path.join("test-results", "plinth-public-search-no-match.png"),
      fullPage: true,
    });
  });
});
