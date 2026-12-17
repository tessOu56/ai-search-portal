import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

const PACK = "pack=metalcraft-studio";
const WAIT = "domcontentloaded";

test.describe("enterprise catalog states", () => {
  test("asset not found — lunar_invoice_shadow_742", async ({ page }) => {
    await page.goto(`/catalog-search?q=lunar_invoice_shadow_742&${PACK}`, {
      waitUntil: WAIT,
    });
    await expect(
      page.getByTestId("catalog-enterprise-state-asset-not-found")
    ).toBeVisible({ timeout: 60_000 });
    await page.screenshot({
      path: "/opt/cursor/artifacts/e2e-catalog-state-asset-not-found.png",
      fullPage: true,
    });
  });

  test("related documentation — fulfillment type API", async ({ page }) => {
    await page.goto(`/catalog-search?q=fulfillment&type=API&${PACK}`, {
      waitUntil: WAIT,
    });
    await expect(
      page.getByTestId("catalog-enterprise-state-related-documentation")
    ).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId("catalog-related-suggestions")).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/e2e-catalog-state-related-docs.png",
      fullPage: true,
    });
  });

  test("access restricted — anonymous fact_orders", async ({ page }) => {
    await page.goto(`/catalog-search?q=fact_orders&${PACK}`, {
      waitUntil: WAIT,
    });
    await expect(
      page.getByTestId("catalog-enterprise-state-access-restricted")
    ).toBeVisible({ timeout: 60_000 });
    await page.screenshot({
      path: "/opt/cursor/artifacts/e2e-catalog-state-access-restricted.png",
      fullPage: true,
    });
  });

  test("product scope — public warehouse query", async ({ page }) => {
    await page.goto(`/catalog-search?q=fact_orders&scope=public&${PACK}`, {
      waitUntil: WAIT,
    });
    await expect(
      page.getByTestId("catalog-enterprise-state-product-scope")
    ).toBeVisible({ timeout: 60_000 });
    await page.screenshot({
      path: "/opt/cursor/artifacts/e2e-catalog-state-product-scope.png",
      fullPage: true,
    });
  });

  test("orders dataset detail — governance profile", async ({ page }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(`/metadata/tbl-orders?${PACK}`, { waitUntil: WAIT });
    await expect(page.getByTestId("dataset-catalog-profile")).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByTestId("dataset-catalog-profile")).toContainText(
      "order_id"
    );
    await expect(page.getByText(/order_fact_ingest|ods_order/)).toBeVisible();
    await page.screenshot({
      path: "/opt/cursor/artifacts/e2e-orders-dataset-catalog-profile.png",
      fullPage: true,
    });
  });

  test("metadata page access restricted shell for anonymous internal asset", async ({
    page,
  }) => {
    await page.goto(`/metadata/tbl-orders?${PACK}`, { waitUntil: WAIT });
    await expect(page.getByTestId("metadata-access-restricted")).toBeVisible({
      timeout: 60_000,
    });
  });
});
