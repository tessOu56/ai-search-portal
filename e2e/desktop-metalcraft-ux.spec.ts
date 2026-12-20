import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";

async function preferZhTwLocale(page: import("@playwright/test").Page) {
  const res = await page.request.post("/api/locale", {
    form: { locale: "zh-TW", next: "/" },
  });
  expect(res.ok()).toBeTruthy();
}

test.describe("desktop metalcraft UX fixes", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("integrate journey: external audience default, APIs before audience panel", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: WAIT });
    await page.getByTestId("home-task-integrate-orders").click();
    await expect(page).toHaveURL(/task=orders-integrate/);
    await expect(page).toHaveURL(/audience=external-partners/);
    await expect(
      page.getByTestId("catalog-audience-external-partners")
    ).toHaveAttribute("aria-selected", "true");
    const apiRow = page.getByRole("link", {
      name: /GET \/api\/v2\/orders\/status/i,
    });
    const audienceEntry = page.getByTestId("catalog-portal-audience-entry");
    const apiBox = await apiRow.boundingBox();
    const audienceBox = await audienceEntry.boundingBox();
    expect(apiBox).toBeTruthy();
    expect(audienceBox).toBeTruthy();
    if (apiBox && audienceBox) {
      expect(apiBox.y).toBeLessThan(audienceBox.y);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });

  test("external partner API detail hides policy simulator; back preserves filter", async ({
    page,
  }) => {
    await page.goto(
      `/catalog-search?q=orders&type=API&${PACK}&task=orders-integrate&audience=external-partners`,
      { waitUntil: WAIT }
    );
    await page.getByTestId("catalog-audience-public-api-metadata").click();
    await expect(page).toHaveURL(/api-orders-status-public/);
    await expect(
      page.getByTestId("metadata-external-partner-api-panel")
    ).toBeVisible();
    await expect(page.getByTestId("metadata-permission-preview")).toHaveCount(
      0
    );
    await expect(
      page.getByTestId("metadata-policy-simulator-disclaimer")
    ).toHaveCount(0);
    await page.getByTestId("metadata-back-to-catalog").click();
    await expect(page).toHaveURL(/catalog-search/);
    await expect(page).toHaveURL(/audience=external-partners/);
    await expect(page).toHaveURL(/type=API/);
    await expect(page).toHaveURL(/task=orders-integrate/);
  });

  test("request detail: blocked purpose shows unified message top and bottom", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto("/", { waitUntil: WAIT });
    await page.getByTestId("home-task-request-detail").click();
    await expect(page).toHaveURL(/tbl-orders/);
    await expect(
      page.getByTestId("metadata-permission-blocked-inline")
    ).toBeVisible();
    await expect(page.getByTestId("access-request-cta")).toHaveCount(0);
    await expect(
      page.getByTestId("metadata-access-blocked-callout")
    ).toBeVisible();
    await expect(page.getByTestId("access-denied-next")).toHaveCount(0);
    const topText = await page
      .getByTestId("metadata-permission-blocked-inline")
      .innerText();
    const bottomText = await page
      .getByTestId("metadata-access-blocked-callout")
      .innerText();
    expect(topText).toMatch(/operations|營運/i);
    expect(bottomText).toMatch(/operations|營運/i);
    expect(topText).not.toMatch(/開始申請|Submit an access request/i);
  });

  test("signed-in requester on external tab sees partner APIs only", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(`/catalog-search?q=orders&${PACK}&task=daily-orders`, {
      waitUntil: WAIT,
    });
    await page.getByTestId("catalog-audience-external-partners").click();
    await expect(page).toHaveURL(/audience=external-partners/);
    await expect(
      page.getByRole("link", { name: /GET \/api\/v2\/orders\/status/i })
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("link", { name: /fact_orders/i })).toHaveCount(
      0
    );
    await expect(
      page.getByRole("link", { name: /每日訂單摘要|Daily Orders Summary/i })
    ).toHaveCount(0);
  });

  test("guest AI fallback preserves pack and finds public order assets", async ({
    page,
  }) => {
    const orderQuestion = "昨天的訂單有幾筆？";
    await page.goto(
      `/?pack=metalcraft-studio&task=daily-orders&q=${encodeURIComponent(orderQuestion)}`,
      { waitUntil: WAIT }
    );
    await expect(page.getByTestId("conversation-shell")).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByTestId("ai-fallback-panel")).toBeVisible({
      timeout: 60_000,
    });
    await page.getByTestId("ai-fallback-takeover").click();
    await expect(page).toHaveURL(/catalog-search/);
    await expect(page).toHaveURL(/pack=metalcraft-studio/);
    await expect(page).toHaveURL(/task=daily-orders/);
    expect(new URL(page.url()).searchParams.get("q")).toBe(orderQuestion);
    await expect(
      page.getByRole("link", {
        name: /每日訂單摘要|Daily Orders Summary/i,
      })
    ).toBeVisible({ timeout: 60_000 });
  });

  test("zh-TW metadata detail avoids English chrome labels", async ({
    page,
  }) => {
    await preferZhTwLocale(page);
    await page.goto(
      `/metadata/agg-daily-orders-summary?pack=metalcraft-studio&task=daily-orders`,
      { waitUntil: WAIT }
    );
    await expect(page.getByTestId("metadata-back-to-catalog")).toHaveText(
      /返回目錄/
    );
    await expect(page.getByText("Back to catalog")).toHaveCount(0);
    await expect(page.getByText("About this asset")).toHaveCount(0);
    await expect(page.getByText("Upstream")).toHaveCount(0);
  });

  test("compact catalog status bar replaces duplicate scope bars", async ({
    page,
  }) => {
    await preferZhTwLocale(page);
    await page.goto(`/catalog-search?${PACK}&task=daily-orders`, {
      waitUntil: WAIT,
    });
    await expect(page.getByTestId("catalog-compact-status-bar")).toBeVisible();
    await expect(page.getByTestId("query-scope-bar")).toBeVisible();
    await expect(page.getByTestId("sample-workspace-banner")).toBeVisible();
    await expect(
      page.getByTestId("catalog-metalcraft-task-strip")
    ).toBeVisible();
    const searchBox = await page
      .getByTestId("catalog-search-submit")
      .boundingBox();
    expect(searchBox).toBeTruthy();
    if (searchBox) {
      expect(searchBox.y).toBeLessThan(700);
    }
    const recommended = page.getByTestId("catalog-recommended-result");
    await expect(recommended).toBeVisible();
    await expect(recommended.getByRole("heading", { level: 2 })).toHaveText(
      /每日訂單摘要/
    );
    await expect(page.getByTestId("catalog-recommended-sample")).toBeVisible();
    const recommendedBox = await recommended.boundingBox();
    const taskBox = await page
      .getByTestId("catalog-metalcraft-task-strip")
      .boundingBox();
    expect(recommendedBox).toBeTruthy();
    expect(taskBox).toBeTruthy();
    if (recommendedBox && taskBox) {
      expect(recommendedBox.y).toBeLessThan(taskBox.y);
    }
  });

  test("Chinese browser language keeps catalog chrome in zh-TW", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      locale: "zh-TW",
      extraHTTPHeaders: {
        "Accept-Language": "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });
    const page = await context.newPage();
    await page.goto(`/catalog-search?q=orders&${PACK}&task=daily-orders`, {
      waitUntil: WAIT,
    });
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-TW");
    await expect(page.getByRole("heading", { name: "目錄搜尋" })).toBeVisible();
    await context.close();
  });
});
