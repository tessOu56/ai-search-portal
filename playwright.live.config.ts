import { defineConfig, devices } from "@playwright/test";

/** Live Worker verification — no webServer; set PLAYWRIGHT_LIVE_URL or default workers.dev */
const baseURL =
  process.env.PLAYWRIGHT_LIVE_URL ?? "https://ai.tess-portfolio.workers.dev";

export default defineConfig({
  testDir: "./e2e/live",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "on",
    navigationTimeout: 60_000,
    actionTimeout: 45_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  outputDir: "/opt/cursor/artifacts/playwright-live-test-results",
});