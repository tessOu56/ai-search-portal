import { expect, type Page } from "@playwright/test";

export const REQUEST_ACCESS_LINK = /Request access|申請存取/i;
export const VIEW_PENDING_LINK = /View pending request|查看進行中申請/i;

/**
 * Opens the HITL confirm step, or asserts a matching pending request already exists
 * (governance seed / prior test). Returns whether a new submission is still needed.
 */
export async function openAccessConfirmOrAssertPending(
  page: Page
): Promise<{ alreadyPending: boolean }> {
  const viewPending = page.getByRole("link", { name: VIEW_PENDING_LINK });
  if ((await viewPending.count()) > 0) {
    await expect(page.getByTestId("access-view-pending-request")).toBeVisible();
    await expect(page.getByTestId("existing-application-card")).toBeVisible();
    return { alreadyPending: true };
  }
  const cta = page.getByTestId("access-request-cta");
  if ((await cta.count()) > 0) {
    await cta.click();
  } else {
    await page.getByRole("link", { name: REQUEST_ACCESS_LINK }).click();
  }
  await expect(page).toHaveURL(/confirm=1/);
  return { alreadyPending: false };
}

export async function submitPendingMarketingOnCustomers(page: Page) {
  await page.goto(
    "/metadata/tbl-customer-profile?purpose=marketing&role=analyst&pack=metalcraft-studio",
    {
      waitUntil: "domcontentloaded",
    }
  );
  await expect(page.getByText("need_approval: true")).toBeVisible({
    timeout: 30_000,
  });
  const { alreadyPending } = await openAccessConfirmOrAssertPending(page);
  if (alreadyPending) {
    return;
  }
  await page.getByRole("button", { name: /Confirm|確認/i }).click();
  const status = page.getByRole("status");
  await expect(status).toContainText("pending_approval");
}

/** Submits a fresh pending row (operations avoids seed marketing pending collision). */
export async function submitFreshPendingOnCustomers(page: Page) {
  await page.goto(
    "/metadata/tbl-customer-profile?purpose=operations&role=analyst&pack=metalcraft-studio",
    {
      waitUntil: "domcontentloaded",
    }
  );
  await expect(page.getByText("need_approval: true")).toBeVisible({
    timeout: 30_000,
  });
  const { alreadyPending } = await openAccessConfirmOrAssertPending(page);
  if (alreadyPending) {
    throw new Error("expected no matching pending seed for operations+analyst");
  }
  await page.getByRole("button", { name: /Confirm|確認/i }).click();
  const status = page.getByRole("status");
  await expect(status).toContainText("pending_approval");
}
