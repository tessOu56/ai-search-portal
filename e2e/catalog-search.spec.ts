import { expect, test } from "@playwright/test";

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
    await page.goto(`${CATALOG}?pack=metalcraft-studio`, {
      waitUntil: WAIT_DOM,
    });
    await expect(page.getByTestId("route-error-shell")).toHaveCount(0);

    await page
      .getByRole("textbox", { name: /Catalog search query|目錄搜尋關鍵字/i })
      .fill("customer");
    await page.getByRole("button", { name: /^(Search|搜尋)$/ }).click();

    await expect(page).toHaveURL(/\/catalog-search\?/);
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

  test("type=Table is preserved on the URL and filters asset rows", async ({
    page,
  }) => {
    await page.goto(
      `${CATALOG}?q=customer&type=Table&pack=metalcraft-studio`,
      {
        waitUntil: WAIT_DOM,
      }
    );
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

  test("public scope lists Plinth products for 925 search", async ({
    page,
  }) => {
    await page.goto(`${CATALOG}?q=925&scope=public&pack=metalcraft-studio`, {
      waitUntil: WAIT_DOM,
    });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-mat-1")
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-mat-1")
    ).toHaveAttribute(
      "href",
      /metalcraft-storefront-eta\.vercel\.app\/en\/works\/prod-mat-1/
    );
  });

  test("orders with API filter surfaces public order API in anonymous scope", async ({
    page,
  }) => {
    await page.goto(
      `${CATALOG}?q=orders&type=API&scope=public&pack=metalcraft-studio`,
      { waitUntil: WAIT_DOM }
    );
    await expect(
      page.getByRole("link", { name: /\/api\/v2\/orders\/status/i })
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("catalog-asset-not-found")).toHaveCount(0);
  });

  test("fulfillment with API filter shows no-type banner not generic not-found", async ({
    page,
  }) => {
    await page.goto(
      `${CATALOG}?q=fulfillment&type=API&scope=public&pack=metalcraft-studio`,
      { waitUntil: WAIT_DOM }
    );
    await expect(page.getByTestId("catalog-asset-no-type-match")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId("catalog-asset-not-found")).toHaveCount(0);
    await expect(page.getByTestId("catalog-related-suggestions")).toBeVisible();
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
