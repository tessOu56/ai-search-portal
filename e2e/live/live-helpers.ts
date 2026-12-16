import path from "node:path";

import { expect, type Page } from "@playwright/test";

const ARTIFACT_DIR = "/opt/cursor/artifacts";

export async function waitForHydration(page: Page) {
  await expect(page.locator("html[data-hydrated='true']")).toBeAttached({
    timeout: 45_000,
  });
}

export async function screenshotStep(
  page: Page,
  name: string
): Promise<string> {
  const safe = name.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 80);
  const filePath = path.join(ARTIFACT_DIR, `live-${safe}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  return filePath;
}

export type DemoRole = "requester" | "reviewer" | "admin";

export async function demoLogin(page: Page, role: DemoRole) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  const btn = page.getByTestId(`demo-login-${role}`);
  await expect(btn).toBeEnabled({ timeout: 15_000 });
  await btn.click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"), {
    timeout: 30_000,
  });
  await waitForHydration(page);
}

export async function demoLogout(page: Page) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  const logout = page.getByTestId("demo-logout");
  if ((await logout.count()) > 0) {
    await logout.click();
  }
}

export async function askInChat(page: Page, query: string) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await waitForHydration(page);
  const composer = page.getByRole("textbox").first();
  await composer.fill(query);
  await composer.press("Enter");
  await expect(page.getByTestId("assistant-turn").first()).toBeVisible({
    timeout: 60_000,
  });
}
