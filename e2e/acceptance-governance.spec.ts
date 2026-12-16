import { expect, type Page, test } from "@playwright/test";

import { openAccessConfirmOrAssertPending } from "./access-helpers";
import { E2E_REQUESTER_TOKEN, E2E_REVIEWER_TOKEN, signIn } from "./auth";

const WAIT_DOM = "domcontentloaded";
const REVIEW_URL = "/access-requests/review?sessionRole=owner";
const PENDING = "pending_approval";

async function countHomePending(page: Page): Promise<number> {
  const pending = page.getByTestId("home-pending-count");
  if ((await pending.count()) === 0) return 0;
  const text = await pending.innerText();
  const match = text.match(/(\d+)/);
  return Number(match?.[1] ?? -1);
}

async function countMyApisPending(page: Page): Promise<number> {
  return page
    .locator(
      '[data-testid="my-apis-application-card"][data-status="pending_approval"]'
    )
    .count();
}

test.describe("acceptance: metadata form persists to review queue (D1 path)", () => {
  test("fresh operations request is visible to reviewer after form submit", async ({
    page,
    browser,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(
      "/metadata/tbl-customer-profile?purpose=operations&role=analyst&pack=metalcraft-studio",
      {
        waitUntil: WAIT_DOM,
      }
    );
    const { alreadyPending } = await openAccessConfirmOrAssertPending(page);
    expect(alreadyPending).toBe(false);
    await page.getByRole("button", { name: /Confirm/i }).click();
    await expect(page.getByRole("status")).toContainText(PENDING);

    const reviewerCtx = await browser.newContext();
    const reviewerPage = await reviewerCtx.newPage();
    await signIn(reviewerPage, E2E_REVIEWER_TOKEN);
    await reviewerPage.goto(REVIEW_URL, { waitUntil: WAIT_DOM });
    await expect(
      reviewerPage
        .getByTestId("access-review-card")
        .filter({ hasText: "operations" })
        .first()
    ).toBeVisible({ timeout: 30_000 });
    await reviewerCtx.close();
  });
});

test.describe("acceptance: governance lifecycle", () => {
  test.describe.configure({ mode: "serial" });
  test.use({ locale: "en-US" });

  test("home pending count equals My requests pending rows", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto("/", { waitUntil: WAIT_DOM });
    const homeCount = await countHomePending(page);
    expect(homeCount).toBeGreaterThanOrEqual(0);

    await page.goto("/my-apis?sessionRole=requester", { waitUntil: WAIT_DOM });
    const myCount = await countMyApisPending(page);
    expect(myCount).toBe(homeCount);
  });

  test("requester submit → reviewer approves → requester sees approved", async ({
    browser,
  }) => {
    const requesterCtx = await browser.newContext();
    const requesterPage = await requesterCtx.newPage();
    await signIn(requesterPage, E2E_REQUESTER_TOKEN);
    await requesterPage.goto(
      "/metadata/tbl-customer-profile?purpose=operations&role=analyst&pack=metalcraft-studio",
      { waitUntil: WAIT_DOM }
    );
    const { alreadyPending } =
      await openAccessConfirmOrAssertPending(requesterPage);
    if (!alreadyPending) {
      await requesterPage.getByRole("button", { name: /Confirm/i }).click();
      await expect(requesterPage.getByRole("status")).toContainText(PENDING);
    }

    const reviewerCtx = await browser.newContext();
    const reviewerPage = await reviewerCtx.newPage();
    await signIn(reviewerPage, E2E_REVIEWER_TOKEN);
    await reviewerPage.goto(REVIEW_URL, { waitUntil: WAIT_DOM });
    await expect(reviewerPage.getByText(PENDING).first()).toBeVisible({
      timeout: 30_000,
    });
    await reviewerPage.getByRole("button", { name: "Approve" }).first().click();
    await expect(
      reviewerPage.getByRole("status").filter({ hasText: "approved" })
    ).toBeVisible();
    await reviewerCtx.close();

    await requesterPage.goto("/my-apis?sessionRole=requester", {
      waitUntil: WAIT_DOM,
    });
    await expect(
      requesterPage
        .locator(
          '[data-testid="my-apis-application-card"][data-status="approved"]'
        )
        .first()
    ).toBeVisible({ timeout: 15_000 });
    await requesterCtx.close();
  });

  test("zero pending on home but request history remains on My requests", async ({
    page,
  }) => {
    await signIn(page, E2E_REVIEWER_TOKEN);
    await page.goto(REVIEW_URL, { waitUntil: WAIT_DOM });
    for (let i = 0; i < 15; i += 1) {
      const approve = page
        .locator('[data-testid="access-review-card"]')
        .getByRole("button", { name: "Approve", disabled: false })
        .first();
      if ((await approve.count()) === 0) break;
      await approve.click();
      await expect(
        page.getByRole("status").filter({ hasText: /approved/i })
      ).toBeVisible({ timeout: 15_000 });
    }

    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto("/en", { waitUntil: WAIT_DOM });
    expect(await countHomePending(page)).toBe(0);
    await expect(page.getByTestId("home-pending-count")).toContainText(
      /Pending requests:\s*0/i
    );

    await page.goto("/my-apis?sessionRole=requester", { waitUntil: WAIT_DOM });
    await expect(page.getByTestId("my-apis-empty-state")).toHaveCount(0);
    await expect(
      page.getByTestId("my-apis-application-card").first()
    ).toBeVisible();
    expect(await countMyApisPending(page)).toBe(0);
  });
});
