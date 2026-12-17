import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

/**
 * Main user journey glue: catalog search → result detail → access request HITL.
 * Status-machine coverage stays in access-request.spec.ts; this file only
 * asserts the handoff from search into the confirm URL.
 */

const WAIT_DOM = "domcontentloaded";

test.describe("search to access request", () => {
  test("catalog result opens HITL confirm for PII", async ({ page }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto("/catalog-search?q=customer", { waitUntil: WAIT_DOM });
    await page
      .getByRole("link", { name: /dim_customer_profile|customer_profile/i })
      .click();
    await expect(page).toHaveURL(/\/metadata\/tbl-customer-profile/);

    await expect(page.getByText("need_approval: true")).toBeVisible({
      timeout: 30_000,
    });
    const accessCta = page.getByTestId("access-request-cta");
    if ((await accessCta.count()) > 0) {
      await accessCta.click();
    } else {
      await page
        .getByRole("link", { name: /Request access|申請存取/i })
        .click();
    }
    await expect(page).toHaveURL(/confirm=1/);
    await page.getByRole("button", { name: /^(Confirm|確認)/ }).click();

    const status = page.getByRole("status");
    await expect(status).toBeVisible();
    await expect(status).toContainText("pending_approval");
  });
});
