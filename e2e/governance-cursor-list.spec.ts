import { expect, test } from "@playwright/test";

import { E2E_ADMIN_TOKEN, E2E_REQUESTER_TOKEN, signIn } from "./auth";

const WAIT = "domcontentloaded";

test.describe("governance URL-synced cursor list", () => {
  test("my-apis filters, reload persistence, pagination, and reset", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(
      "/my-apis?sessionRole=requester&listMode=cursor&limit=2&status=approved",
      { waitUntil: WAIT }
    );
    await expect(page.getByTestId("governance-list-controls")).toBeVisible();

    await page.getByTestId("governance-filter-q").fill("customer");
    await page.getByTestId("governance-apply-filters").click();
    await expect(page).toHaveURL(/q=customer/);
    await page.reload();
    await expect(page).toHaveURL(/q=customer/);

    const next = page
      .getByTestId("governance-cursor-pagination")
      .getByRole("link", { name: /next|下一頁/i });
    if (await next.isVisible()) {
      await next.click();
      await expect(page).toHaveURL(/cursor=/);
      await page.reload();
      await expect(page).toHaveURL(/cursor=/);
    }

    await page.getByTestId("governance-reset-filters").click();
    await expect(page).not.toHaveURL(/q=customer/);
  });

  test("audit trail filter toolbar syncs to URL", async ({ page }) => {
    await signIn(page, E2E_ADMIN_TOKEN);
    await page.goto(
      "/access-requests/audit?listMode=cursor&limit=3&status=denied",
      { waitUntil: WAIT }
    );
    await expect(page.getByTestId("governance-list-controls")).toBeVisible();
    await page.getByTestId("governance-apply-filters").click();
    await page.reload();
    await expect(page).toHaveURL(/listMode=cursor/);
  });
});
