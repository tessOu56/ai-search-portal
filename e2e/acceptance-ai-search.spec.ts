import { expect, type Page, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

const WAIT_DOM = "domcontentloaded";
const ASSISTANT_TIMEOUT_MS = 45_000;
const ASSISTANT_TURN = "assistant-turn";

async function waitForHydration(page: Page) {
  await expect(page.locator("html[data-hydrated='true']")).toBeAttached({
    timeout: 30_000,
  });
}

async function ask(page: Page, q: string) {
  await page.goto(`/?q=${encodeURIComponent(q)}`, { waitUntil: WAIT_DOM });
  await waitForHydration(page);
  await expect(page.getByTestId("conversation-shell")).toBeVisible({
    timeout: 30_000,
  });
}

test.describe("AI search acceptance", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
  });

  test("answered: orders question links to supporting metadata assets", async ({
    page,
  }) => {
    await ask(page, "Find APIs and datasets related to orders");
    const turn = page.getByTestId(ASSISTANT_TURN);
    await expect(turn).toBeVisible({ timeout: ASSISTANT_TIMEOUT_MS });
    await expect(turn).toHaveAttribute("data-chat-outcome", "answered");
    await expect(page.getByTestId("chat-request-id")).toBeAttached();
    const primary = page.getByTestId("chat-next-action").first();
    await expect(primary).toHaveAttribute("href", /\/metadata\/api-orders/);
  });

  test("no result: states no match and preserves query in manual catalog href", async ({
    page,
  }) => {
    const q = "zz_no_catalog_match_xyzzy_e2e_99";
    await ask(page, q);
    const turn = page.getByTestId(ASSISTANT_TURN);
    await expect(turn).toBeVisible({ timeout: ASSISTANT_TIMEOUT_MS });
    await expect(turn).toHaveAttribute("data-chat-outcome", "no_result");
    await expect(turn).toContainText(/尚無直接命中|No direct catalog match/i);
    const catalog = page
      .getByTestId("chat-next-action")
      .filter({ hasText: /目錄|catalog/i })
      .first();
    await expect(catalog).toHaveAttribute("href", new RegExp(`q=${q}`));
    await expect(catalog).toHaveAttribute("href", /intent=manual/);
    await expect(page.getByTestId("ai-fallback-panel")).toHaveCount(0);
  });

  test("PII and customer_profile upstream samples stay on-topic in English", async ({
    page,
  }) => {
    await ask(page, "Which datasets contain PII and what access do I need?");
    const piiTurn = page.getByTestId(ASSISTANT_TURN);
    await expect(piiTurn).toBeVisible({ timeout: ASSISTANT_TIMEOUT_MS });
    await expect(piiTurn).toContainText(/customer_profile/i);
    await expect(piiTurn).not.toContainText(/已理解/);

    await ask(page, "What is the upstream lineage of customer_profile?");
    const lineageTurn = page.getByTestId(ASSISTANT_TURN);
    await expect(lineageTurn).toBeVisible({ timeout: ASSISTANT_TIMEOUT_MS });
    await expect(lineageTurn).toContainText(/analytics/i);
    await expect(lineageTurn).not.toContainText(/email|phone|SSOT/i);
  });
});

test.describe("AI search timeout degradation", () => {
  test.skip(
    !process.env.E2E_CHAT_TIMEOUT_CASE,
    "Set E2E_CHAT_TIMEOUT_CASE=1 with AGENT_CHAT_INJECT_DELAY_MS and VITE_CHAT_STREAM_TIMEOUT_MS on the dev server"
  );

  test("timeout: distinct from no-result and prefills manual catalog", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await ask(page, "orders API status check timeout case");
    await expect(page.getByTestId("ai-fallback-panel")).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByTestId("ai-fallback-panel")).toHaveAttribute(
      "data-fallback-reason",
      "timeout"
    );
    const takeover = page.getByTestId("ai-fallback-takeover");
    await expect(takeover).toHaveAttribute("href", /intent=ai-fallback/);
    await expect(page.getByRole("alert")).toContainText(/timed out/i);
    await expect(page.getByTestId("chat-request-id-visible")).toBeVisible();
    await expect(page.getByTestId("chat-retry-ai")).toBeVisible();
    await expect(page.getByTestId(ASSISTANT_TURN)).not.toHaveAttribute(
      "data-chat-outcome",
      "no_result"
    );
  });
});
