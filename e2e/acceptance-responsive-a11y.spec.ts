import { expect, type Page, test } from "@playwright/test";

const VIEWPORTS = [
  { label: "mobile-390", width: 390, height: 844 },
  { label: "tablet-768", width: 768, height: 1024 },
  { label: "tablet-820", width: 820, height: 1180 },
  { label: "narrow-320", width: 320, height: 568 },
  { label: "desktop", width: 1280, height: 800 },
] as const;

async function prepEn(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("locale", "en");
      localStorage.setItem("i18nextLng", "en");
    } catch {
      /* ignore */
    }
  });
}

async function assertNoHorizontalPageScroll(page: Page) {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth + 1);
}

async function assertTableScrollContained(page: Page) {
  const scroll = page.getByTestId("results-table-scroll");
  if ((await scroll.count()) === 0) return;
  const box = await scroll.first().boundingBox();
  expect(box?.width).toBeGreaterThan(0);
  const pageOverflow = await page.evaluate(() => {
    const el = document.querySelector(
      '[data-testid="results-table-scroll"]'
    ) as HTMLElement | null;
    if (!el) return null;
    return el.scrollWidth > el.clientWidth;
  });
  if (pageOverflow) {
    await assertNoHorizontalPageScroll(page);
  }
}

for (const vp of VIEWPORTS) {
  test.describe(`acceptance layout @ ${vp.label}`, () => {
    test.use({
      locale: "en-US",
      viewport: { width: vp.width, height: vp.height },
      hasTouch: vp.width <= 820,
    });

    test("home and catalog without horizontal page scroll", async ({
      page,
    }) => {
      await prepEn(page);
      await page.goto("/en");
      await expect(
        page.getByRole("heading", { level: 1 }).first()
      ).toBeVisible();
      await assertNoHorizontalPageScroll(page);

      await page.goto("/catalog-search?q=orders&pack=metalcraft-studio");
      await expect(page.locator("table").first()).toBeVisible({
        timeout: 20_000,
      });
      await assertTableScrollContained(page);
      await assertNoHorizontalPageScroll(page);
    });

    test("sidebar toggle when present", async ({ page }) => {
      await prepEn(page);
      await page.goto("/catalog-search");
      await expect(page.locator("html[data-hydrated='true']")).toBeAttached({
        timeout: 30_000,
      });
      const toggle = page
        .getByTestId("workspace-topbar")
        .getByRole("button", { name: "Directory" });
      if ((await toggle.count()) === 0) {
        test.skip(true, "nav toggle not shown at this breakpoint");
      }
      await toggle.click();
      await expect(page.locator("#overview-directory")).toBeVisible({
        timeout: 15_000,
      });
      await assertNoHorizontalPageScroll(page);
    });
  });
}

test.describe("acceptance: desktop 200% reflow", () => {
  test.use({
    locale: "en-US",
    viewport: { width: 640, height: 500 },
  });

  test("composer and catalog remain usable at scaled desktop width", async ({
    page,
  }) => {
    await prepEn(page);
    await page.goto("/en");
    await expect(page.getByTestId("home-cta-tour")).toBeVisible();
    const send = page.locator('button[type="submit"][data-star-hot]').first();
    const box = await send.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
    await assertNoHorizontalPageScroll(page);
  });
});

test.describe("acceptance: keyboard tour", () => {
  test.use({ locale: "en-US" });

  test("demo requester can reach each tour step link by keyboard", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByTestId("demo-login-requester").click();
    await expect(page).toHaveURL(/\//);

    await page.locator("body").focus();
    const seen = new Set<string>();
    for (let i = 0; i < 60; i += 1) {
      await page.keyboard.press("Tab");
      const testId = await page.evaluate(() => {
        const el = document.activeElement;
        return el instanceof HTMLElement
          ? el.getAttribute("data-testid")
          : null;
      });
      if (testId?.startsWith("home-tour-step-")) seen.add(testId);
      if (seen.size >= 3) break;
    }
    expect(seen.has("home-tour-step-1")).toBe(true);
    expect(seen.has("home-tour-step-2")).toBe(true);
    expect(seen.has("home-tour-step-3")).toBe(true);
  });
});
