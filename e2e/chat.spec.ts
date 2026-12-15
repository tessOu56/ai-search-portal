import { expect, type Page, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

/**
 * Flagship chat journey — golden ask → offline fixture → know→act links.
 * Prefer testids and hrefs over i18n copy. SSR chips are visible at
 * DOMContentLoaded; wait for the client effect marker before clicking.
 */

const WAIT_DOM = "domcontentloaded";
const ASSISTANT_TIMEOUT_MS = 45_000;
const ASSISTANT_TURN = "assistant-turn";
const PII_QUESTION = "Which datasets contain PII and what access do I need?";
const PII_RE = /PII/i;

async function waitForHydration(page: Page) {
  await expect(page.locator("html[data-hydrated='true']")).toBeAttached({
    timeout: 30_000,
  });
}

test.describe("chat journey", () => {
  test("golden question chip opens a conversation and streams next actions", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto("/", { waitUntil: WAIT_DOM });
    await expect(page.getByTestId("route-error-shell")).toHaveCount(0);
    await waitForHydration(page);

    const chip = page
      .getByTestId("golden-question")
      .filter({ hasText: PII_RE });
    await expect(chip).toBeVisible();
    await chip.click();

    await expect(page.getByTestId("conversation-shell")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId("conversation-workspace")).toBeVisible();
    await expect(page.getByTestId("user-turn")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId(ASSISTANT_TURN)).toBeVisible({
      timeout: ASSISTANT_TIMEOUT_MS,
    });

    const nextAction = page.getByTestId("chat-next-action").first();
    await expect(nextAction).toBeVisible({ timeout: 30_000 });
    await expect(nextAction).toHaveAttribute(
      "href",
      /\/metadata\/tbl-customer-profile/
    );
    await expect(nextAction).toHaveAttribute("data-rank", "primary");
    const turn = page.getByTestId(ASSISTANT_TURN);
    await expect(turn).toContainText(/customer_profile/i);
    await expect(turn).toContainText(/consent_log|access|approval/i);
    await expect(turn).not.toContainText(/已理解/);
    await expect(page.getByTestId("chat-continue-facets")).toHaveCount(0);
  });

  test("?q= deep-link auto-submits the pending query", async ({ page }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(`/?q=${encodeURIComponent(PII_QUESTION)}`, {
      waitUntil: WAIT_DOM,
    });
    await waitForHydration(page);
    await expect(page.getByTestId("conversation-shell")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId("conversation-workspace")).toBeVisible();
    await expect(page.getByTestId("user-turn")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId(ASSISTANT_TURN)).toBeVisible({
      timeout: ASSISTANT_TIMEOUT_MS,
    });
    await expect(page.getByTestId("chat-next-action").first()).toBeVisible({
      timeout: ASSISTANT_TIMEOUT_MS,
    });
  });

  test("customer_profile lineage sample lists upstream assets in English", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(
      `/?q=${encodeURIComponent("What is the upstream lineage of customer_profile?")}`,
      { waitUntil: WAIT_DOM }
    );
    await waitForHydration(page);
    const turn = page.getByTestId(ASSISTANT_TURN);
    await expect(turn).toBeVisible({ timeout: ASSISTANT_TIMEOUT_MS });
    await expect(turn).toContainText(/analytics/i);
    await expect(turn).not.toContainText(/已理解|email|phone|SSOT/i);
    const primary = page.getByTestId("chat-next-action").first();
    await expect(primary).toHaveAttribute(
      "href",
      /\/metadata\/tbl-customer-profile/
    );
  });

  test("orders sample has one primary and one secondary next step", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(
      `/?q=${encodeURIComponent("Find APIs and datasets related to orders")}`,
      { waitUntil: WAIT_DOM }
    );
    await waitForHydration(page);
    await expect(page.getByTestId(ASSISTANT_TURN)).toBeVisible({
      timeout: ASSISTANT_TIMEOUT_MS,
    });
    const actions = page.getByTestId("chat-next-action");
    await expect(actions).toHaveCount(2);
    await expect(actions.nth(0)).toHaveAttribute("data-rank", "primary");
    await expect(actions.nth(0)).toHaveAttribute(
      "href",
      /\/metadata\/api-orders/
    );
    await expect(actions.nth(1)).toHaveAttribute("data-rank", "secondary");
    await expect(actions.nth(1)).toHaveAttribute(
      "href",
      /\/catalog-search\?q=orders/
    );
    await expect(page.getByTestId("chat-continue-facets")).toHaveCount(0);
  });
});
