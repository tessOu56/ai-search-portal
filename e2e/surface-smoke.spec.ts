import { expect, type Page, test } from "@playwright/test";

const WAIT = "domcontentloaded";
const DEPTH = "Maximum update depth";
const CATALOG_SEARCH = "/catalog-search";

const NAV_HREFS = [
  "/?view=dashboard",
  CATALOG_SEARCH,
  `${CATALOG_SEARCH}/dictionary`,
  "/metadata",
  "/access-requests/review?sessionRole=owner",
  "/my-apis?sessionRole=requester",
  "/insights",
  "/items",
  "/dishes",
  "/recipes",
  "/vitals",
  "/release-notes",
];

const DETAIL_HREFS = [
  "/metadata/ds-plinth-products-public?pack=metalcraft-studio&scope=public",
  "/dishes/dish-three-cup-chicken",
  "/items/1",
  "/release-notes/1.0.0",
];

async function assertHealthy(page: Page) {
  await expect(page.getByTestId("route-error-shell")).toHaveCount(0, {
    timeout: 15_000,
  });
  await expect(page.getByText(DEPTH)).toHaveCount(0);
}

test.describe("surface smoke", () => {
  test("removed planning and create paths 404", async ({ page }) => {
    for (const path of ["/site-map", "/items/new"]) {
      const response = await page.goto(path, { waitUntil: WAIT });
      expect(response?.status(), path).toBe(404);
      await expect(page.getByTestId("route-error-shell")).toBeVisible();
    }
  });

  test("locale POST keeps catalog-search path and query", async ({ page }) => {
    const response = await page.request.post("/api/locale", {
      form: { locale: "en", next: `${CATALOG_SEARCH}?q=pii` },
    });
    expect(response.ok()).toBeTruthy();
    const landed = new URL(response.url());
    expect(landed.pathname).toBe(CATALOG_SEARCH);
    expect(landed.searchParams.get("q")).toBe("pii");
  });

  test("bare /access-requests hops to the review queue", async ({ page }) => {
    const response = await page.goto("/access-requests?sessionRole=owner", {
      waitUntil: WAIT,
    });
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe("/access-requests/review");
    expect(new URL(page.url()).searchParams.get("sessionRole")).toBe("owner");
    await assertHealthy(page);
  });

  test("experience destinations and details render without the error shell", async ({
    page,
  }) => {
    for (const href of [...NAV_HREFS, ...DETAIL_HREFS]) {
      await page.goto(href, { waitUntil: WAIT });
      await assertHealthy(page);
    }
  });

  test("insights chart mounts without error shell", async ({ page }) => {
    await page.goto("/insights", { waitUntil: WAIT });
    await assertHealthy(page);
    await expect(page.getByTestId("insights-chart")).toBeVisible();
    await expect(page.locator(".recharts-responsive-container")).toBeVisible({
      timeout: 15_000,
    });
  });

  test("deep routes mark Overview current and omit create/detail nav rows", async ({
    page,
  }) => {
    await page.goto(CATALOG_SEARCH, { waitUntil: WAIT });
    const topbar = page.getByTestId("workspace-topbar");
    await expect(
      topbar.getByRole("link", { name: /Overview|總覽/ })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("link", { name: /Catalog search|目錄搜尋/ })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "New item" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Item detail" })).toHaveCount(
      0
    );
    await expect(page.getByRole("link", { name: "Dish detail" })).toHaveCount(
      0
    );
    await expect(page.getByRole("link", { name: /^Site map/ })).toHaveCount(0);
  });

  test("desktop chrome search opens catalog search", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: WAIT });
    await page
      .getByTestId("workspace-topbar")
      .getByRole("link", {
        name: /Search datasets, APIs, and terms|搜尋資料集/,
      })
      .click();
    await expect(page).toHaveURL(/\/catalog-search/);
    await assertHealthy(page);
  });

  test("375 topbar stays one row of icons", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/dishes", { waitUntil: WAIT });
    const topbar = page.getByTestId("workspace-topbar");
    await expect(topbar).toBeVisible();
    const box = await topbar.boundingBox();
    expect(box?.height ?? 99).toBeLessThan(72);
    await expect(topbar.getByRole("link", { name: /Ask|提問/ })).toBeVisible();
    await expect(
      topbar.getByRole("link", { name: /Overview|總覽/ })
    ).toBeVisible();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
