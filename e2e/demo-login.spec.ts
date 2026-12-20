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

function footerDemoLogout(page: Page) {
  return page.getByRole("contentinfo").getByTestId("demo-logout");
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
    await expect(page.getByTestId("demo-login-requester")).toBeVisible();
    await expect(page.getByTestId("demo-login-reviewer")).toBeVisible();
    await expect(page.getByTestId("demo-login-admin")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.getByTestId("demo-login-requester").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(footerDemoLogout(page)).toBeVisible();
  });

  test("reviewer login lands on the review queue", async ({ page }) => {
    await page.goto("/login", { waitUntil: WAIT_DOM });
    await waitForHydration(page);
    await page.getByTestId("demo-login-reviewer").click();
    await expect(page).toHaveURL(/\/access-requests\/review/);
    await expect(
      page.getByRole("heading", { name: "Access review" })
    ).toBeVisible({ timeout: 30_000 });
  });

  test("admin login lands on audit trail and shows top nav entry", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: WAIT_DOM });
    await waitForHydration(page);
    await page.getByTestId("demo-login-admin").click();
    await expect(page).toHaveURL(/\/access-requests\/audit/);
    await expect(page.getByTestId("topnav-admin-audit")).toBeVisible({
      timeout: 30_000,
    });
    await page.goto("/", { waitUntil: WAIT_DOM });
    await expect(page.getByTestId("topnav-admin-audit")).toBeVisible({
      timeout: 60_000,
    });
  });

  test("login page shows role descriptions", async ({ page }) => {
    await page.goto("/login", { waitUntil: WAIT_DOM });
    await waitForHydration(page);
    // Check that role descriptions are visible
    await expect(
      page.getByText(/Recommended for first visit|建議首次瀏覽/)
    ).toBeVisible();
    await expect(
      page.getByText(/pending access requests|待審的存取申請/)
    ).toBeVisible();
  });

  test("logged-out sample click preserves query and runs after login", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: WAIT_DOM });
    await waitForHydration(page);

    // Click a sample question while logged out
    const chip = page
      .getByTestId("golden-question")
      .filter({ hasText: PII_RE });
    await expect(chip).toBeVisible();
    await chip.click();

    // The URL should now have ?q= with the question
    await expect(page).toHaveURL(/\?q=/);

    // The unauthenticated panel should show
    await expect(page.getByTestId("chat-login-required")).toBeVisible({
      timeout: 30_000,
    });

    // Click login and select requester
    await page.getByTestId("demo-login-chat-cta").click();
    await waitForHydration(page);
    await page.getByTestId("demo-login-requester").click();

    // After login, should be back on home with the question running
    await expect(page).toHaveURL(/\?q=/);
    await expect(page.getByTestId("assistant-turn")).toBeVisible({
      timeout: 45_000,
    });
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
    await expect(footerDemoLogout(page)).toBeVisible({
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
