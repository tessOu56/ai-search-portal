import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";
const REPORT_QUESTION = "我要做每日訂單報表";
const ACCESSIBLE_VERDICT = "catalog-verdict-accessible";
const VERDICT_IDS = [
  ACCESSIBLE_VERDICT,
  "catalog-verdict-restricted-found",
  "catalog-verdict-related-docs-only",
  "catalog-verdict-empty",
] as const;

function expectSearchParam(
  page: import("@playwright/test").Page,
  key: string,
  value: string
) {
  expect(new URL(page.url()).searchParams.get(key)).toBe(value);
}

async function expectOnlyVerdict(
  page: import("@playwright/test").Page,
  testId: (typeof VERDICT_IDS)[number]
) {
  const surface = page.getByTestId("catalog-search-surface");
  await expect(surface).toBeVisible({ timeout: 60_000 });
  if (testId === ACCESSIBLE_VERDICT) {
    await expect(surface).toHaveAttribute("data-result-state", "accessible");
  } else {
    await expect(page.getByTestId(testId)).toBeVisible({ timeout: 60_000 });
  }
  for (const other of VERDICT_IDS) {
    if (other === testId || other === ACCESSIBLE_VERDICT) continue;
    await expect(page.getByTestId(other)).toHaveCount(0);
  }
}

test.describe("guest daily-orders report journey", () => {
  test("guest catalog search keeps the report question through detail and back", async ({
    page,
  }) => {
    const catalog = `/catalog-search?q=${encodeURIComponent(REPORT_QUESTION)}&${PACK}&task=daily-orders`;
    await page.goto(catalog, { waitUntil: WAIT });
    await expect(
      page.getByTestId("guest-catalog-ai-boundary-hint")
    ).toBeVisible({ timeout: 15_000 });
    await expectOnlyVerdict(page, ACCESSIBLE_VERDICT);
    const aggregate = page.getByTestId(
      "catalog-result-name-agg-daily-orders-summary"
    );
    await expect(aggregate).toBeVisible({ timeout: 60_000 });
    await page
      .getByTestId("catalog-result-description-agg-daily-orders-summary")
      .click();
    await expect(page).toHaveURL(/agg-daily-orders-summary/);
    expectSearchParam(page, "catQ", REPORT_QUESTION);
    const profile = page.getByTestId("aggregate-catalog-profile");
    await expect(profile).toBeVisible();
    await expect(profile).toContainText(/Asia\/Taipei|UTC\+8/);
    await expect(profile).toContainText(/T\+1|Daily batch/i);
    await expect(profile).toContainText(/Cancel before payment|取消/);
    await expect(
      page.getByTestId("aggregate-synthetic-row").first()
    ).toBeVisible();
    await expect(
      page.getByTestId("aggregate-live-query-boundary")
    ).toBeVisible();
    await expect(page.getByTestId("metadata-permission-preview")).toBeVisible();
    await page.getByTestId("metadata-back-to-catalog").click();
    await expect(page).toHaveURL(/catalog-search/);
    expectSearchParam(page, "q", REPORT_QUESTION);
    await expect(page).toHaveURL(/metalcraft-studio/);
    await expect(aggregate).toBeVisible({ timeout: 60_000 });
  });

  test("guest ask states the login boundary and catalog takeover keeps the question", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: WAIT });
    await expect(
      page.getByTestId("guest-catalog-ai-boundary-hint")
    ).toContainText(/示範登入|demo sign-in/i);
    await page.goto(
      `/?q=${encodeURIComponent(REPORT_QUESTION)}&${PACK}&task=daily-orders`,
      { waitUntil: WAIT }
    );
    await expect(page.getByTestId("chat-login-required")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId("user-turn")).toContainText(REPORT_QUESTION);
    const takeover = page.getByTestId("ai-fallback-takeover");
    const takeoverHref = await takeover.getAttribute("href");
    expect(takeoverHref).toBeTruthy();
    expect(
      new URL(takeoverHref ?? "", "http://localhost").searchParams.get("q")
    ).toBe(REPORT_QUESTION);
    await takeover.click();
    await expect(page).toHaveURL(/catalog-search/);
    await expect(
      page.getByTestId("catalog-result-name-agg-daily-orders-summary")
    ).toBeVisible({ timeout: 60_000 });
  });

  test("yesterday order count answers in Traditional Chinese with the aggregate first", async ({
    browser,
  }) => {
    const context = await browser.newContext({ locale: "en-US" });
    const page = await context.newPage();
    const question = "昨天有幾筆訂單？";
    await page.goto(
      `/?q=${encodeURIComponent(question)}&${PACK}&task=daily-orders`,
      { waitUntil: WAIT }
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-TW");
    await expect(page.getByTestId("chat-login-required")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText("連線中斷")).toHaveCount(0);
    await page.getByTestId("demo-login-chat-cta").click();
    await page.getByTestId("demo-login-requester").click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get("q"))
      .toBe(question);
    const answer = page.getByTestId("assistant-turn");
    await expect(answer).toBeVisible({ timeout: 45_000 });
    await expect(answer).toContainText("每日訂單摘要");
    await expect(answer).toContainText(/即時/);
    await expect(answer).not.toContainText("does not query");
    await expect(answer).not.toContainText("fact_orders");
    const primary = page.getByTestId("chat-next-action").first();
    await expect(primary).toHaveText(/開啟每日訂單摘要/);
    await expect(primary).toHaveAttribute(
      "href",
      /\/metadata\/agg-daily-orders-summary/
    );
    await expect(primary).not.toHaveAttribute("href", /q=daily(\+|%20)orders/i);
    await primary.click();
    await expect(page).toHaveURL(/\/metadata\/agg-daily-orders-summary/);
    // `/` stays zh-TW, but `/metadata` follows Accept-Language when no locale
    // cookie is set. This context is en-US, so the English title is correct.
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { name: "Daily Orders Summary" })
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/0 筆|查無符合|No matching/i)).toHaveCount(0);
    await context.close();

    const zhContext = await browser.newContext({
      locale: "zh-TW",
      extraHTTPHeaders: {
        "Accept-Language": "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });
    const zhPage = await zhContext.newPage();
    await zhPage.goto(
      `/metadata/agg-daily-orders-summary?${PACK}&task=daily-orders`,
      { waitUntil: WAIT }
    );
    await expect(zhPage.locator("html")).toHaveAttribute("lang", "zh-TW");
    await expect(
      zhPage.getByRole("heading", { name: "每日訂單摘要" })
    ).toBeVisible({ timeout: 30_000 });
    await zhContext.close();
  });

  test("demo login returns to the same report question", async ({ page }) => {
    await page.goto(
      `/?q=${encodeURIComponent(REPORT_QUESTION)}&${PACK}&task=daily-orders`,
      { waitUntil: WAIT }
    );
    await page.getByTestId("demo-login-chat-cta").click();
    await page.getByTestId("demo-login-requester").click();
    await expect
      .poll(() => new URL(page.url()).searchParams.get("q"))
      .toBe(REPORT_QUESTION);
    const answer = page.getByTestId("assistant-turn");
    await expect(answer).toBeVisible({ timeout: 45_000 });
    await expect(answer).toContainText(/每日訂單摘要|Daily Orders Summary/);
    await expect(answer).toContainText(/Asia\/Taipei|UTC\+8/);
    await expect(answer).toContainText(/T\+1/);
    await expect(answer).toContainText(/即時訂單筆數|live order counts/i);
    await expect(answer).not.toContainText("GET /api/v2/orders");
  });

  test("four catalog verdicts stay mutually exclusive", async ({
    page,
    browser,
  }) => {
    await page.goto(
      `/catalog-search?q=${encodeURIComponent("每日訂單")}&${PACK}`,
      { waitUntil: WAIT }
    );
    await expectOnlyVerdict(page, ACCESSIBLE_VERDICT);

    await page.goto(`/catalog-search?q=fact_orders&${PACK}`, {
      waitUntil: WAIT,
    });
    await expectOnlyVerdict(page, "catalog-verdict-restricted-found");

    await page.goto(`/catalog-search?q=fulfillment&type=API&${PACK}`, {
      waitUntil: WAIT,
    });
    await expectOnlyVerdict(page, "catalog-verdict-related-docs-only");

    await page.goto(`/catalog-search?q=lunar_invoice_shadow_742&${PACK}`, {
      waitUntil: WAIT,
    });
    await expectOnlyVerdict(page, "catalog-verdict-empty");

    await page.goto(
      `/catalog-search?q=lunar_invoice_shadow_742&${PACK}&task=daily-orders`,
      { waitUntil: WAIT }
    );
    await expectOnlyVerdict(page, "catalog-verdict-empty");
    const pinned = page.getByTestId("catalog-recommended-result");
    await expect(pinned).toBeVisible();
    await expect(pinned).toHaveAttribute("data-demo-task", "daily-orders");
    // Default Playwright locale is en-US; catalog-search follows Accept-Language.
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(pinned).toContainText(
      "This is not a hit for the current search."
    );
    await expect(pinned).toContainText("Daily Orders Summary");

    const zhContext = await browser.newContext({
      locale: "zh-TW",
      extraHTTPHeaders: {
        "Accept-Language": "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });
    const zhPage = await zhContext.newPage();
    await zhPage.goto(
      `/catalog-search?q=lunar_invoice_shadow_742&${PACK}&task=daily-orders`,
      { waitUntil: WAIT }
    );
    await expectOnlyVerdict(zhPage, "catalog-verdict-empty");
    const zhPinned = zhPage.getByTestId("catalog-recommended-result");
    await expect(zhPinned).toBeVisible();
    await expect(zhPinned).toHaveAttribute("data-demo-task", "daily-orders");
    await expect(zhPage.locator("html")).toHaveAttribute("lang", "zh-TW");
    await expect(zhPinned).toContainText("這不是這次搜尋的命中");
    await expect(zhPinned).toContainText("每日訂單摘要");
    await zhContext.close();
  });

  test("requester can open an application path and reviewer can open the queue", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(
      `/metadata/tbl-customer-profile?purpose=marketing&role=analyst&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(page.getByText("need_approval: true")).toBeVisible({
      timeout: 30_000,
    });
    await page.context().clearCookies();
    await page.goto("/login", { waitUntil: WAIT });
    await page.getByTestId("demo-login-reviewer").click();
    await expect(page).toHaveURL(/\/access-requests\/review/);
  });

  test("report results stay usable on phone, tablet, desktop, keyboard, and 200% zoom", async ({
    page,
  }) => {
    const catalog = `/catalog-search?q=${encodeURIComponent(REPORT_QUESTION)}&${PACK}&task=daily-orders`;
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(catalog, { waitUntil: WAIT });
      await expect(
        page.getByTestId("catalog-result-name-agg-daily-orders-summary")
      ).toBeVisible({ timeout: 60_000 });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(
        overflow.clientWidth + 1
      );
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(catalog, { waitUntil: WAIT });
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(
      () => document.activeElement?.tagName ?? ""
    );
    expect(focused.length).toBeGreaterThan(0);
    await page
      .getByRole("textbox", { name: /Catalog search query|目錄/i })
      .focus();
    await expect(
      page.getByRole("textbox", { name: /Catalog search query|目錄/i })
    ).toBeFocused();

    await page.evaluate(() => {
      document.documentElement.style.zoom = "200%";
    });
    await expect(
      page.getByTestId("catalog-result-name-agg-daily-orders-summary")
    ).toBeVisible();
  });
});
