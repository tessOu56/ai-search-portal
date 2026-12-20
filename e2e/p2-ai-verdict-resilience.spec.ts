import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";
const ASSISTANT_TURN = "assistant-turn";

test.describe("P2 AI verdict and catalog resilience", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
  });

  test("related_docs_only AI path shows honest copy and catalog context", async ({
    page,
  }) => {
    await page.goto(
      `/?q=${encodeURIComponent("payment fulfillment")}&${PACK}&task=daily-orders`,
      { waitUntil: WAIT }
    );
    const turn = page.getByTestId(ASSISTANT_TURN);
    await expect(turn).toBeVisible({ timeout: 45_000 });
    await expect(turn).toHaveAttribute(
      "data-chat-outcome",
      "related_docs_only"
    );
    await expect(turn).toHaveAttribute("data-pack", "metalcraft-studio");
    await expect(turn).toHaveAttribute(
      "data-result-state",
      "related_docs_only"
    );
    await expect(page.getByTestId("ai-catalog-verdict-panel")).toContainText(
      /只有相關文件|Related documentation only/i
    );
    await expect(turn).not.toContainText(/\b42\b/);
  });

  test("responsive daily-orders and provenance layouts without horizontal overflow", async ({
    page,
  }) => {
    const viewports = [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 640, height: 400 },
    ] as const;
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto(`/catalog-search?${PACK}&task=daily-orders`, {
        waitUntil: WAIT,
      });
      await expect(page.getByTestId("catalog-search-surface")).toBeVisible({
        timeout: 60_000,
      });
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth + 2
      );
      expect(overflow).toBe(false);
    }
  });

  test("catalogExec=timeout preserves pack task q with retry CTA", async ({
    page,
  }) => {
    const q = encodeURIComponent("每日訂單");
    await page.goto(
      `/catalog-search?q=${q}&${PACK}&task=daily-orders&catalogExec=timeout`,
      { waitUntil: WAIT }
    );
    const panel = page.getByTestId("catalog-search-resilience-panel");
    await expect(panel).toBeVisible({ timeout: 30_000 });
    await expect(panel).toHaveAttribute("data-pack", "metalcraft-studio");
    await expect(panel).toHaveAttribute("data-result-state", "timeout");
    await expect(panel).toBeInViewport();
  });

  test("catalogExec=error stays distinct from timeout and empty", async ({
    page,
  }) => {
    const q = encodeURIComponent("我要做每日訂單報表");
    await page.goto(
      `/catalog-search?q=${q}&${PACK}&task=daily-orders&catalogExec=error`,
      { waitUntil: WAIT }
    );
    const panel = page.getByTestId("catalog-search-resilience-panel");
    await expect(panel).toBeVisible({ timeout: 30_000 });
    await expect(panel).toHaveAttribute("data-pack", "metalcraft-studio");
    await expect(panel).toHaveAttribute("data-result-state", "error");
    await expect(panel).toContainText(
      /目錄搜尋暫時無法完成|Catalog search could not finish/
    );
    await expect(page.getByTestId("catalog-verdict-empty")).toHaveCount(0);
    await expect(page.getByTestId("catalog-search-retry")).toBeVisible();
    await expect(panel).toBeInViewport();
  });
});
