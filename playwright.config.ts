import { defineConfig, devices } from "@playwright/test";

/**
 * E2E baseline (T-2026-015).
 *
 * Philosophy: assert STATE and SIDE EFFECTS (policy decision values, access
 * request status machine transitions, URL contract), not brittle UI copy.
 *
 * The dev server is mock-first and fully offline (in-process policy service +
 * context-pack fixtures), so E2E needs no external services and no secrets.
 */
export default defineConfig({
  testDir: "./e2e",
  testIgnore: ["**/dictionary-perf.measure.ts", "**/live/**"],
  timeout: 60_000,
  // Metadata loaders + Vite cold start contend under parallel workers on Windows.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI
    ? [["list"], ["junit", { outputFile: "reports/e2e-junit.xml" }]]
    : [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
    // Remix/Vite pages can keep the "load" event open under HMR; assert on DOM.
    navigationTimeout: 60_000,
    actionTimeout: process.env.CI ? 45_000 : 30_000,
  },
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: process.env.CI ? 0.18 : 0.12,
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: ["**/mobile-layout.spec.ts", "**/live/**"],
    },
    {
      name: "mobile-390",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
      testMatch: "**/mobile-layout.spec.ts",
    },
    {
      name: "tablet-768",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
      testMatch: "**/mobile-layout.spec.ts",
    },
    {
      name: "tablet-820",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 820, height: 1180 },
        hasTouch: true,
      },
      testMatch: "**/mobile-layout.spec.ts",
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    // predev builds contracts + agent-core before the vite server boots.
    timeout: 180_000,
    env: {
      ...process.env,
      // Node SSR for E2E: Workers dev does not inject shell env into process.env
      // (AUTH_NOT_CONFIGURED → sign-in 503). Production/Workers builds unchanged.
      BUILD_TARGET: "node",
      // wrangler typings may mark these as string; fallbacks still apply at runtime.

      ADMIN_API_TOKEN: process.env.ADMIN_API_TOKEN ?? "dev-admin-token",
      REVIEWER_API_TOKEN:
        process.env.REVIEWER_API_TOKEN ?? "dev-reviewer-token",
      REQUESTER_API_TOKEN:
        process.env.REQUESTER_API_TOKEN ?? "dev-requester-token",

      DEMO_LOGIN_ENABLED: "true",
      RATE_LIMIT_DISABLED: "1",
    },
  },
});
