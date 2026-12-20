import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

/**
 * Flagship search journey — URL contract + result handoff to metadata detail.
 * Assert machine-visible state (URL, asset id, testids), not i18n sentences.
 */

const WAIT_DOM = "domcontentloaded";
const CATALOG = "/catalog-search";

test.describe("catalog search journey", () => {
  test("query submits through the URL contract and links to asset detail", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(`${CATALOG}?q=customer&pack=metalcraft-studio`, {
      waitUntil: WAIT_DOM,
    });
    await expect(page.getByTestId("route-error-shell")).toHaveCount(0);
    await expect(page).toHaveURL(/q=customer/);
    await expect(page).toHaveURL(/pack=metalcraft-studio/);
    const detail = page.getByRole("link", {
      name: /dim_customer_profile|customer_profile/i,
    });
    await expect(detail).toBeVisible({ timeout: 60_000 });
    await expect(detail).toHaveAttribute(
      "href",
      /\/metadata\/tbl-customer-profile/
    );

    await detail.click();
    await expect(page).toHaveURL(/\/metadata\/tbl-customer-profile/);
    await expect(page.getByText("allow: false")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText("need_approval: true")).toBeVisible();
  });

  test("recommended plate keeps a long API name readable at 390px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      `${CATALOG}?q=orders&type=API&pack=metalcraft-studio&task=orders-integrate&audience=external-partners`,
      { waitUntil: WAIT_DOM }
    );
    const plate = page.getByTestId("catalog-recommended-result");
    await expect(plate).toBeVisible({ timeout: 60_000 });
    await expect(plate).toContainText(/GET \/api\/v2\/orders\/status/i);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("type=Table is preserved on the URL and filters asset rows", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(`${CATALOG}?q=customer&type=Table&pack=metalcraft-studio`, {
      waitUntil: WAIT_DOM,
    });
    await expect(page).toHaveURL(/type=Table/);
    await expect(page.getByText("type=Table")).toBeVisible({
      timeout: 30_000,
    });
    await expect(
      page.getByRole("link", {
        name: /dim_customer_profile|customer_profile/i,
      })
    ).toBeVisible();
  });

  test("public scope lists Plinth prod-mat-2 for 925 search", async ({
    page,
  }) => {
    await page.goto(`${CATALOG}?q=925&scope=public&pack=metalcraft-studio`, {
      waitUntil: WAIT_DOM,
    });
    await expect(page.getByTestId("plinth-mirror-freshness")).toBeVisible({
      timeout: 30_000,
    });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-mat-2")
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-mat-2")
    ).toHaveAttribute(
      "href",
      /metalcraft-storefront-eta\.vercel\.app\/en\/works\/prod-mat-2/
    );
  });

  for (const query of ["ring", "925", "摺紋純銀戒指"] as const) {
    test(`public scope finds Plinth products for ${query}`, async ({
      page,
    }) => {
      await page.goto(
        `${CATALOG}?q=${encodeURIComponent(query)}&scope=public&pack=metalcraft-studio`,
        { waitUntil: WAIT_DOM }
      );
      await expect(
        page.locator("[data-testid^='catalog-plinth-shop-plinth-']").first()
      ).toBeVisible({ timeout: 30_000 });
    });
  }

  test("public scope no-match shows Plinth empty actions not metadata", async ({
    page,
  }) => {
    await page.goto(
      `${CATALOG}?q=zzz-no-plinth-match-xyz&scope=public&pack=metalcraft-studio`,
      { waitUntil: WAIT_DOM }
    );
    await expect(page.getByTestId("plinth-public-not-found")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId("plinth-public-empty-actions")).toBeVisible();
    await expect(
      page.getByTestId("plinth-public-empty-edit-query")
    ).toBeVisible();
    await expect(
      page.getByTestId("plinth-public-empty-back-market")
    ).toBeVisible();
    await expect(
      page.getByTestId("plinth-public-empty-back-market")
    ).toHaveAttribute("href", /\/en\/shop$/);
    await expect(
      page.getByTestId("plinth-public-empty-back-market")
    ).not.toHaveAttribute("href", /\/market/);
    await expect(page.getByTestId("catalog-knowledge-section")).toHaveCount(0);
    await expect(page.getByTestId("catalog-related-suggestions")).toHaveCount(
      0
    );
  });

  test("orders with API in public scope stays Plinth-only (no enterprise API row)", async ({
    page,
  }) => {
    await page.goto(
      `${CATALOG}?q=orders&type=API&scope=public&pack=metalcraft-studio`,
      { waitUntil: WAIT_DOM }
    );
    await expect(
      page.getByRole("link", { name: /\/api\/v2\/orders\/status/i })
    ).toHaveCount(0);
    await expect(page.getByTestId("plinth-public-not-found")).toBeVisible({
      timeout: 30_000,
    });
  });

  test("Plinth productId deep link resolves prod-phy-18", async ({ page }) => {
    await page.goto(
      `${CATALOG}?source=plinth&productId=prod-phy-18&scope=public&pack=metalcraft-studio`,
      { waitUntil: WAIT_DOM }
    );
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-phy-18")
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-phy-18")
    ).toHaveAttribute("href", /\/works\/prod-phy-18/);
  });

  test("unknown Plinth productId shows unsynced notice", async ({ page }) => {
    await page.goto(
      `${CATALOG}?source=plinth&productId=non-existent-id&scope=public&pack=metalcraft-studio`,
      { waitUntil: WAIT_DOM }
    );
    await expect(
      page.getByTestId("plinth-product-unsynced-notice")
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("plinth-public-not-found")).toHaveCount(0);
    await expect(
      page.getByTestId("plinth-unsynced-back-plinth")
    ).toHaveAttribute("href", /\/works\/non-existent-id/);
    await expect(
      page.getByTestId("plinth-unsynced-browse-catalog")
    ).toBeVisible();
  });

  test("embed-style public entry shows Plinth catalog without query", async ({
    page,
  }) => {
    await page.goto(`/embed/search?scope=public&pack=metalcraft-studio`, {
      waitUntil: WAIT_DOM,
    });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-exp-1")
    ).toBeVisible({ timeout: 30_000 });
  });
});
