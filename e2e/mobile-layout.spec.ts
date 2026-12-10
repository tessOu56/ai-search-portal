import { expect, test } from "@playwright/test";

/**
 * Mobile/tablet layout smoke + screenshot baselines (audit PR C).
 * Projects: mobile-390, tablet-768, tablet-820 (see playwright.config.ts).
 */
test.describe("mobile / tablet layout", () => {
  test.use({ locale: "en-US" });

  test("home tap targets and first screen", async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem("locale", "en");
        localStorage.setItem("i18nextLng", "en");
      } catch {
        /* ignore */
      }
    });
    await page.goto("/");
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

    await expect(page).toHaveScreenshot(`home-${testInfo.project.name}.png`, {
      fullPage: false,
      maxDiffPixelRatio: 0.03,
    });
  });

  test("catalog orders: assets in first screen + scroll hint", async ({
    page,
  }, testInfo) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem("locale", "en");
      } catch {
        /* ignore */
      }
    });
    await page.goto("/catalog-search?q=orders&pack=enterprise-mau");
    await page.waitForLoadState("networkidle");

    const table = page.locator("table").first();
    await expect(table).toBeVisible({ timeout: 15_000 });
    const top = await table.evaluate((el) => el.getBoundingClientRect().top);
    const viewport = page.viewportSize()?.height ?? 0;
    expect(top).toBeLessThan(viewport - 40);

    if ((page.viewportSize()?.width ?? 0) <= 820) {
      await expect(page.getByText(/swipe sideways|左右滑動/i)).toBeVisible();
      await expect(page.getByTestId("results-table-scroll")).toBeVisible();
    }

    await expect(page).toHaveScreenshot(
      `catalog-orders-${testInfo.project.name}.png`,
      {
        fullPage: false,
        maxDiffPixelRatio: 0.03,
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
    await page.goto("/?view=dashboard");
    const directory = page.getByRole("button", { name: /directory/i });
    await expect(directory).toBeVisible();
    const box = await directory.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

    await expect(page).toHaveScreenshot(
      `overview-${testInfo.project.name}.png`,
      {
        fullPage: false,
        maxDiffPixelRatio: 0.03,
      }
    );
  });
});
