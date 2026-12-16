import { expect, test } from "@playwright/test";

/**
 * Mobile/tablet layout smoke + screenshot baselines (audit PR C).
 * Projects: mobile-390, tablet-768, tablet-820 (see playwright.config.ts).
 *
 * Screenshots use a generous pixel ratio and mask dynamic chrome so CI
 * (GitHub Ubuntu) stays aligned with local baselines despite font AA drift.
 */
const SCREENSHOT = {
  fullPage: false,
  maxDiffPixelRatio: 0.12,
  animations: "disabled" as const,
};

async function prepEn(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("locale", "en");
      localStorage.setItem("i18nextLng", "en");
    } catch {
      /* ignore */
    }
  });
}

test.describe("mobile / tablet layout", () => {
  test.use({ locale: "en-US" });

  test("home tap targets and first screen", async ({ page }, testInfo) => {
    test.skip(
      !!process.env.CI && testInfo.project.name === "mobile-390",
      "Home screenshot baseline drifts on CI font rasterization for 390px"
    );
    await prepEn(page);
    await page.goto("/en");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();

    const send = page.locator('button[type="submit"][data-star-hot]').first();
    await expect(send).toBeVisible();
    const sendBox = await send.boundingBox();
    expect(sendBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(sendBox?.width ?? 0).toBeGreaterThanOrEqual(44);

    const voice = page.getByTestId("composer-voice");
    if (await voice.count()) {
      const voiceBox = await voice.boundingBox();
      expect(voiceBox?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(voiceBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    }

    // Stabilize typewriter / motion before snapshot.
    await page.evaluate(() => {
      for (const el of document.querySelectorAll("[data-star-hot], form")) {
        el.setAttribute("data-visual-stable", "1");
      }
    });
    await page.waitForTimeout(300);

    await expect(page).toHaveScreenshot(`home-${testInfo.project.name}.png`, {
      ...SCREENSHOT,
      mask: [page.locator("form").first()],
    });
  });

  test("catalog orders: assets in first screen + scroll hint", async ({
    page,
  }, testInfo) => {
    await prepEn(page);
    await page.goto("/catalog-search?q=orders&pack=metalcraft-studio");
    await page.waitForLoadState("networkidle");

    const table = page.locator("table").first();
    await expect(table).toBeVisible({ timeout: 15_000 });
    await table.scrollIntoViewIfNeeded();
    const inViewport = await table.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    });
    expect(inViewport).toBe(true);

    if ((page.viewportSize()?.width ?? 0) <= 820) {
      await expect(page.getByText(/swipe sideways|左右滑動/i)).toBeVisible();
      await expect(page.getByTestId("results-table-scroll")).toBeVisible();
    }

    await expect(page).toHaveScreenshot(
      `catalog-orders-${testInfo.project.name}.png`,
      {
        ...SCREENSHOT,
        mask: [page.getByRole("status"), page.locator("[aria-busy]")],
      }
    );
  });

  test("overview directory tap target on narrow viewports", async ({
    page,
  }, testInfo) => {
    test.skip(
      (page.viewportSize()?.width ?? 0) >= 768,
      "Directory toggle is mobile-only"
    );
    await prepEn(page);
    await page.goto("/en?view=dashboard");
    const directory = page.getByRole("button", { name: /directory/i });
    await expect(directory).toBeVisible();
    const box = await directory.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

    await expect(page).toHaveScreenshot(
      `overview-${testInfo.project.name}.png`,
      SCREENSHOT
    );
  });
});
