import { expect, test } from "@playwright/test";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";

test.describe("metalcraft daily orders P0 journey", () => {
  test("desktop guest: home task → catalog → aggregate detail → back preserves query", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: WAIT });
    await page.getByTestId("home-task-daily-order-counts").click();
    await expect(page).toHaveURL(/task=daily-orders/);
    await expect(page).toHaveURL(/metalcraft-studio/);
    await expect(page.getByTestId("daily-orders-journey-boundary")).toBeVisible(
      {
        timeout: 60_000,
      }
    );
    const aggregateLink = page.getByRole("link", {
      name: /每日訂單摘要|Daily Orders Summary/i,
    });
    await expect(aggregateLink).toBeVisible({ timeout: 60_000 });
    const nameBox = await aggregateLink.boundingBox();
    expect(nameBox?.width ?? 0).toBeGreaterThan(80);
    await aggregateLink.click();
    await expect(page).toHaveURL(/agg-daily-orders-summary/);
    await expect(page.getByTestId("metadata-permission-preview")).toBeVisible();
    await expect(
      page.getByTestId("metadata-policy-simulator-disclaimer")
    ).toBeVisible();
    await expect(page.getByTestId("aggregate-catalog-profile")).toBeVisible();
    await expect(page.getByTestId("aggregate-catalog-profile")).toContainText(
      /Asia\/Taipei|UTC\+8/i
    );
    await expect(
      page.getByTestId("aggregate-synthetic-row").first()
    ).toBeVisible();
    await page.getByTestId("metadata-back-to-catalog").click();
    await expect(page).toHaveURL(/catalog-search/);
    await expect(page).toHaveURL(/q=/);
    await expect(page).toHaveURL(/metalcraft-studio/);
    await expect(page).toHaveURL(/task=daily-orders/);
    await expect(page.getByTestId("daily-orders-journey-boundary")).toBeVisible(
      {
        timeout: 60_000,
      }
    );
  });

  test("restricted search does not show empty results with restricted verdict", async ({
    page,
  }) => {
    await page.goto(`/catalog-search?q=fact_orders&${PACK}`, {
      waitUntil: WAIT,
    });
    await expect(
      page.getByTestId("catalog-verdict-restricted-found")
    ).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByTestId("catalog-verdict-empty")).toHaveCount(0);
    await expect(page.getByText(/0 筆|查無|沒有符合/)).toHaveCount(0);
  });

  test("demo sign-in from metadata preserves pack and updates permission card", async ({
    page,
  }) => {
    const catalog = `/catalog-search?q=${encodeURIComponent("每日訂單")}&${PACK}&task=daily-orders`;
    await page.goto(catalog, { waitUntil: WAIT });
    const link = page.getByRole("link", {
      name: /每日訂單摘要|Daily Orders Summary/i,
    });
    await expect(link).toBeVisible({ timeout: 60_000 });
    await link.click();
    await expect(
      page.getByTestId("metadata-permission-demo-sign-in")
    ).toBeVisible();
    await page.getByTestId("metadata-permission-demo-sign-in").click();
    await expect(page).toHaveURL(/\/login/);
    expect(page.url()).toContain(encodeURIComponent("metalcraft-studio"));
    await page.getByTestId("demo-login-requester").click();
    expect(page.url()).toMatch(/agg-daily-orders-summary/);
    expect(page.url()).toContain("metalcraft-studio");
    await expect(page.getByTestId("metadata-permission-preview")).toBeVisible();
    await expect(
      page.getByTestId("metadata-permission-demo-sign-in")
    ).toHaveCount(0);
  });

  test("responsive smoke at mobile, tablet, and 200% zoom", async ({
    page,
  }) => {
    const paths = [
      { width: 390, height: 844, label: "mobile" },
      { width: 768, height: 1024, label: "tablet" },
    ] as const;
    for (const vp of paths) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`/catalog-search?${PACK}&task=daily-orders`, {
        waitUntil: WAIT,
      });
      await expect(
        page.getByTestId("daily-orders-journey-boundary")
      ).toBeVisible({
        timeout: 60_000,
      });
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/catalog-search?${PACK}&task=daily-orders`, {
      waitUntil: WAIT,
    });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await expect(
      page.getByTestId("daily-orders-journey-boundary")
    ).toBeVisible();
  });
});
