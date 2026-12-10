import { expect, type Page, test } from "@playwright/test";

import {
  E2E_ADMIN_TOKEN,
  E2E_REQUESTER_TOKEN,
  E2E_REVIEWER_TOKEN,
  signIn,
} from "./auth";

/**
 * T-2026-068 — review center approve / edit / reject (Journey C continuation).
 *
 * Asserts lifecycle + audit side effects, not UI copy sentences.
 */

const PII_ASSET = "/metadata/tbl-customers";
const WAIT_DOM = "domcontentloaded";
const REVIEW_URL = "/access-requests/review?sessionRole=owner";
const PENDING = "pending_approval";
const AUDIT_API = "/api/audit?limit=20";

async function submitPendingApproval(page: Page) {
  await signIn(page, E2E_REQUESTER_TOKEN);
  await page.goto(`${PII_ASSET}?purpose=marketing&role=analyst`, {
    waitUntil: WAIT_DOM,
  });
  await expect(page.getByText("need_approval: true")).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole("link", { name: "Request access" }).click();
  await expect(page).toHaveURL(/confirm=1/);
  await page.getByRole("button", { name: "Confirm" }).click();
  const status = page.getByRole("status");
  await expect(status).toContainText(PENDING);
}

test.describe("access review center (T-068)", () => {
  test("two-context approve: requester in context A, reviewer in context B sees and approves", async ({
    browser,
  }) => {
    // This test verifies the fix for the P0 bug:
    // A request created by requester in context A must be visible and
    // approvable by reviewer in a fresh context B (different isolate on Workers).

    // Context A: Requester submits the request
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await signIn(pageA, E2E_REQUESTER_TOKEN);
    await pageA.goto(`${PII_ASSET}?purpose=marketing&role=analyst`, {
      waitUntil: WAIT_DOM,
    });
    await expect(pageA.getByText("need_approval: true")).toBeVisible({
      timeout: 30_000,
    });
    await pageA.getByRole("link", { name: "Request access" }).click();
    await expect(pageA).toHaveURL(/confirm=1/);
    await pageA.getByRole("button", { name: "Confirm" }).click();
    const statusA = pageA.getByRole("status");
    await expect(statusA).toContainText(PENDING);
    await contextA.close();

    // Context B: Reviewer opens review queue in a FRESH context
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await signIn(pageB, E2E_REVIEWER_TOKEN);
    await pageB.goto(REVIEW_URL, { waitUntil: WAIT_DOM });
    await expect(
      pageB.getByRole("heading", { name: "Access review" })
    ).toBeVisible({ timeout: 30_000 });

    // The row from context A should be visible (this was the bug!)
    await expect(pageB.getByText(PENDING).first()).toBeVisible({
      timeout: 30_000,
    });

    // Approve should succeed (this was 404 before the D1 fix)
    await pageB.getByRole("button", { name: "Approve" }).first().click();
    await expect(
      pageB.getByRole("status").filter({ hasText: "approved" })
    ).toBeVisible();
    await contextB.close();
  });

  test("approve path: pending → approved + audit decision_id", async ({
    page,
  }) => {
    await submitPendingApproval(page);
    await signIn(page, E2E_REVIEWER_TOKEN);

    await page.goto(REVIEW_URL, { waitUntil: WAIT_DOM });
    await expect(
      page.getByRole("heading", { name: "Access review" })
    ).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(PENDING).first()).toBeVisible();

    await page.getByRole("button", { name: "Approve" }).first().click();
    await expect(
      page.getByRole("status").filter({ hasText: "approved" })
    ).toBeVisible();

    const audit = await page.request.get(AUDIT_API, {
      headers: { Authorization: `Bearer ${E2E_ADMIN_TOKEN}` },
    });
    expect(audit.ok()).toBeTruthy();
    const body = (await audit.json()) as {
      data: Array<{
        action: string;
        decisionId?: string;
        outcome?: string;
      }>;
    };
    const approveEvent = body.data.find(
      (e) => e.action === "access_request.approve" && e.outcome === "approved"
    );
    expect(approveEvent).toBeTruthy();
    expect(approveEvent?.decisionId).toBeTruthy();
  });

  test("reject path: pending → denied + audit", async ({ page }) => {
    await submitPendingApproval(page);
    await signIn(page, E2E_REVIEWER_TOKEN);

    await page.goto(REVIEW_URL, { waitUntil: WAIT_DOM });
    await expect(page.getByText(PENDING).first()).toBeVisible({
      timeout: 30_000,
    });

    await page.getByRole("button", { name: "Reject" }).first().click();
    await expect(
      page.getByRole("status").filter({ hasText: "denied" })
    ).toBeVisible();

    const audit = await page.request.get(AUDIT_API, {
      headers: { Authorization: `Bearer ${E2E_ADMIN_TOKEN}` },
    });
    const body = (await audit.json()) as {
      data: Array<{ action: string; outcome?: string; decisionId?: string }>;
    };
    const denyEvent = body.data.find(
      (e) => e.action === "access_request.deny" && e.outcome === "denied"
    );
    expect(denyEvent?.decisionId).toBeTruthy();
  });

  test("edit path: pending stays pending with updated purpose", async ({
    page,
  }) => {
    await submitPendingApproval(page);
    await signIn(page, E2E_REVIEWER_TOKEN);

    await page.goto(REVIEW_URL, { waitUntil: WAIT_DOM });
    await expect(page.getByText(PENDING).first()).toBeVisible({
      timeout: 30_000,
    });

    const card = page
      .getByTestId("access-review-card")
      .filter({ hasText: PENDING })
      .first();
    await card.getByTestId("review-edit-purpose").selectOption("operations");
    await card.getByTestId("review-edit-role").selectOption("engineer");
    await card.getByRole("button", { name: "Edit", exact: true }).click();

    await expect(
      page.getByRole("status").filter({ hasText: "edited" })
    ).toBeVisible();
    await expect(page.getByText("operations · engineer").first()).toBeVisible();
    await expect(page.getByText(PENDING).first()).toBeVisible();

    const audit = await page.request.get(AUDIT_API, {
      headers: { Authorization: `Bearer ${E2E_ADMIN_TOKEN}` },
    });
    const body = (await audit.json()) as {
      data: Array<{ action: string; outcome?: string; decisionId?: string }>;
    };
    const editEvent = body.data.find(
      (e) => e.action === "access_request.edit" && e.outcome === "edited"
    );
    expect(editEvent?.decisionId).toBeTruthy();
  });
});
