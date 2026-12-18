import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, E2E_REVIEWER_TOKEN, signIn } from "./auth";

const WAIT_DOM = "domcontentloaded";

test.describe("homepage round-2 UX", () => {
  test.use({ locale: "en-US" });

  test("one primary tour CTA and secondary catalog; no demo login CTAs", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: WAIT_DOM });
    await expect(page.getByTestId("home-cta-tour")).toBeVisible();
    await expect(page.getByTestId("home-cta-catalog")).toBeVisible();
    await expect(page.getByTestId("home-start-demo")).toHaveCount(0);
    await expect(page.getByTestId("home-cta-demo")).toHaveCount(0);
  });

  test("requester pending count matches My requests", async ({ page }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto("/en", { waitUntil: WAIT_DOM });
    const pending = page.getByTestId("home-pending-count");
    await expect(pending).toBeVisible();
    await expect(pending).toContainText(/Pending requests:\s*\d+/i);
    const match = (await pending.innerText()).match(/(\d+)/);
    const homeCount = Number(match?.[1] ?? -1);
    expect(homeCount).toBeGreaterThanOrEqual(0);

    await page.goto("/my-apis?sessionRole=requester", { waitUntil: WAIT_DOM });
    if (homeCount === 0) {
      await expect(page.getByText(/No applications yet/i)).toBeVisible();
    } else {
      await expect(page.getByText(/No applications yet/i)).toHaveCount(0);
      await expect(
        page
          .locator(
            '[data-testid="my-apis-application-card"][data-status="pending_approval"]'
          )
          .first()
      ).toBeVisible({ timeout: 15_000 });
    }
  });

  test("reviewer sees review queue label", async ({ page }) => {
    await signIn(page, E2E_REVIEWER_TOKEN);
    await page.goto("/en", { waitUntil: WAIT_DOM });
    const pending = page.getByTestId("home-pending-count");
    await expect(pending).toBeVisible();
    await expect(pending).toContainText(/Review queue:\s*\d+/i);
  });

  test("keyboard Tab reaches tour and catalog CTAs", async ({ page }) => {
    await page.goto("/", { waitUntil: WAIT_DOM });
    await page.locator("body").focus();
    let foundTour = false;
    let foundCatalog = false;
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press("Tab");
      const handle = await page.evaluateHandle(() => document.activeElement);
      const testId = await handle.evaluate((el) =>
        el instanceof HTMLElement ? el.getAttribute("data-testid") : null
      );
      if (testId === "home-cta-tour") foundTour = true;
      if (testId === "home-cta-catalog") foundCatalog = true;
      if (foundTour && foundCatalog) break;
    }
    expect(foundTour).toBe(true);
    expect(foundCatalog).toBe(true);
  });
});
