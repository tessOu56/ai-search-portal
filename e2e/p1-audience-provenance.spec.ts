import { expect, test } from "@playwright/test";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";

test.describe("P1 audience split and provenance shortcuts", () => {
  test("internal vs external audience tabs on catalog entry", async ({
    page,
  }) => {
    await page.goto(`/catalog-search?${PACK}&task=daily-orders`, {
      waitUntil: WAIT,
    });
    await expect(page.getByTestId("catalog-portal-audience-entry")).toBeVisible(
      {
        timeout: 30_000,
      }
    );
    await expect(
      page.getByTestId("catalog-audience-internal-ops")
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByTestId("catalog-audience-agg-daily-orders")
    ).toBeVisible();
    await page.getByTestId("catalog-audience-external-partners").click();
    await expect(page).toHaveURL(/audience=external-partners/);
    await expect(
      page.getByTestId("catalog-audience-external-panel")
    ).toBeVisible();
    await expect(page.getByTestId("catalog-audience-api-sample")).toContainText(
      "MC-DEMO-7F3A"
    );
  });

  test("Plinth productId direct datasource shortcut prod-phy-18", async ({
    page,
  }) => {
    await page.goto(
      `/catalog-search?source=plinth&productId=prod-phy-18&scope=public&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(
      page.getByTestId("plinth-product-datasource-shortcut")
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-phy-18")
    ).toBeVisible();
    await expect(
      page.getByTestId("plinth-shortcut-back-plinth")
    ).toHaveAttribute("href", /\/works\/prod-phy-18/);
  });

  test("unmapped Plinth productId shows unsynced notice not empty search", async ({
    page,
  }) => {
    await page.goto(
      `/catalog-search?source=plinth&productId=non-existent-id&scope=public&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(
      page.getByTestId("plinth-product-unsynced-notice")
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("plinth-public-not-found")).toHaveCount(0);
  });

  test("nx-playground eventSource nact-tokyo provenance shortcut", async ({
    page,
  }) => {
    await page.goto(
      `/en/search?source=nx-playground&eventSource=nact-tokyo&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(
      page.getByTestId("nx-playground-event-source-shortcut")
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByTestId("nx-playground-back-event-portal")
    ).toHaveAttribute("href", /collector=nact-tokyo/);
  });
});
