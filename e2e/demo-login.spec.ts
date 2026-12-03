import { expect, type Page, test } from "@playwright/test";

/**
 * Demo login + mobile Ask viewport. Prefers testids and hrefs over copy.
 * Requires Playwright webServer DEMO_LOGIN_ENABLED=true (see playwright.config).
 */

const WAIT_DOM = "domcontentloaded";
const PII_QUESTION = "Which datasets contain PII and what access do I need?";
const PII_RE = /PII/i;

async function waitForHydration(page: Page) {
  await expect(page.locator("html[data-hydrated='true']")).toBeAttached({
    timeout: 30_000,
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const result = await page.evaluate(() => {
    const width = window.innerWidth;
    const overflowing = [
      ...document.querySelectorAll("a, button, [data-testid]"),
    ]
      .filter((el) => {
        const rect = (el as HTMLElement).getBoundingClientRect();
        return rect.width > 0 && rect.right > width + 1;
      })
      .map((el) => ({
        testid: el.getAttribute("data-testid"),
        text: (el.textContent || "").trim().slice(0, 80),
        right: Math.round((el as HTMLElement).getBoundingClientRect().right),
      }));
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      overflowing,
    };
  });
  expect(
    result.scrollWidth,
    "document should not scroll horizontally"
  ).toBeLessThanOrEqual(result.clientWidth + 1);
  expect(result.overflowing).toEqual([]);
}

test.describe("demo login", () => {
  test("one-click requester entry sets a session and reaches home", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: WAIT_DOM });
    await waitForHydration(page);
    await expect(page.getByTestId("demo-login-page")).toBeVisible();
    await expect(page.getByTestId("demo-login-banner")).toBeVisible();
    await page.getByTestId("demo-login-requester").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("demo-logout")).toBeVisible();
  });
});

test.describe("mobile Ask viewport", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("logged-out PII ask prompts demo login instead of connection lost", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: WAIT_DOM });
    await waitForHydration(page);
    const chip = page
      .getByTestId("golden-question")
      .filter({ hasText: PII_RE });
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page.getByTestId("chat-login-required")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(/Connection lost/i)).toHaveCount(0);
    await expect(page.getByText(/連線中斷/)).toHaveCount(0);
    await expect(page.getByTestId("demo-login-chat-cta")).toBeVisible();
    await expect(page.getByTestId("demo-login-chat-cta")).toHaveAttribute(
      "href",
      /\/login/
    );
    await expect(page.getByTestId("ai-fallback-standard-925")).toHaveCount(0);
    await expect(page.getByText("925", { exact: true })).toHaveCount(0);
    await expect(page.getByText("18K", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Auction", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Physical", { exact: true })).toHaveCount(0);
    await assertNoHorizontalOverflow(page);
    const demoData = page.getByTestId("footer-demo-data");
    await expect(demoData).toBeVisible();
    await expect(demoData).toHaveAttribute("href", "/#demo-data");
  });

  test("logged-in PII ask returns a grounded answer at 390px", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: WAIT_DOM });
    await waitForHydration(page);
    await page.getByTestId("demo-login-requester").click();
    await expect(page.getByTestId("demo-logout")).toBeVisible({
      timeout: 30_000,
    });
    await page.goto(`/?q=${encodeURIComponent(PII_QUESTION)}`, {
      waitUntil: WAIT_DOM,
    });
    await waitForHydration(page);
    await expect(page.getByTestId("assistant-turn")).toBeVisible({
      timeout: 45_000,
    });
    await expect(page.getByTestId("chat-login-required")).toHaveCount(0);
    await expect(page.getByText(/Connection lost/i)).toHaveCount(0);
    const turn = page.getByTestId("assistant-turn");
    await expect(turn).toContainText(/PII|customer_profile|權限|access/i, {
      timeout: 45_000,
    });
    await assertNoHorizontalOverflow(page);
  });
});
