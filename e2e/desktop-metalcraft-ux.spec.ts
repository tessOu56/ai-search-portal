import { expect, test } from "@playwright/test";

import { E2E_REQUESTER_TOKEN, signIn } from "./auth";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";

test.describe("desktop metalcraft UX fixes", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("integrate journey: external audience default, APIs before audience panel", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: WAIT });
    await page.getByTestId("home-task-integrate-orders").click();
    await expect(page).toHaveURL(/task=orders-integrate/);
    await expect(page).toHaveURL(/audience=external-partners/);
    await expect(
      page.getByTestId("catalog-audience-external-partners")
    ).toHaveAttribute("aria-selected", "true");
    const apiRow = page.getByRole("link", {
      name: /GET \/api\/v2\/orders\/status/i,
    });
    const audienceEntry = page.getByTestId("catalog-portal-audience-entry");
    const apiBox = await apiRow.boundingBox();
    const audienceBox = await audienceEntry.boundingBox();
    expect(apiBox).toBeTruthy();
    expect(audienceBox).toBeTruthy();
    if (apiBox && audienceBox) {
      expect(apiBox.y).toBeLessThan(audienceBox.y);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });

  test("external partner API detail hides policy simulator; back preserves filter", async ({
    page,
  }) => {
    await page.goto(
      `/catalog-search?q=orders&type=API&${PACK}&task=orders-integrate&audience=external-partners`,
      { waitUntil: WAIT }
    );
    await page.getByTestId("catalog-audience-public-api-metadata").click();
    await expect(page).toHaveURL(/api-orders-status-public/);
    await expect(
      page.getByTestId("metadata-external-partner-api-panel")
    ).toBeVisible();
    await expect(page.getByTestId("metadata-permission-preview")).toHaveCount(
      0
    );
    await expect(
      page.getByTestId("metadata-policy-simulator-disclaimer")
    ).toHaveCount(0);
    await page.getByTestId("metadata-back-to-catalog").click();
    await expect(page).toHaveURL(/catalog-search/);
    await expect(page).toHaveURL(/audience=external-partners/);
    await expect(page).toHaveURL(/type=API/);
    await expect(page).toHaveURL(/task=orders-integrate/);
  });

  test("request detail: blocked purpose shows unified message top and bottom", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto("/", { waitUntil: WAIT });
    await page.getByTestId("home-task-request-detail").click();
    await expect(page).toHaveURL(/tbl-orders/);
    await expect(
      page.getByTestId("metadata-permission-blocked-inline")
    ).toBeVisible();
    await expect(page.getByTestId("access-request-cta")).toHaveCount(0);
    await expect(
      page.getByTestId("metadata-access-blocked-callout")
    ).toBeVisible();
    await expect(page.getByTestId("access-denied-next")).toHaveCount(0);
    const topText = await page
      .getByTestId("metadata-permission-blocked-inline")
      .innerText();
    const bottomText = await page
      .getByTestId("metadata-access-blocked-callout")
      .innerText();
    expect(topText).toMatch(/operations|營運/i);
    expect(bottomText).toMatch(/operations|營運/i);
    expect(topText).not.toMatch(/開始申請|Submit an access request/i);
  });

  test("compact catalog status bar replaces duplicate scope bars", async ({
    page,
  }) => {
    await page.goto(`/catalog-search?${PACK}&task=daily-orders`, {
      waitUntil: WAIT,
    });
    await expect(page.getByTestId("catalog-compact-status-bar")).toBeVisible();
    await expect(page.getByTestId("query-scope-bar")).toHaveCount(0);
    await expect(
      page.getByTestId("catalog-metalcraft-task-strip")
    ).toBeVisible();
    const stripBox = await page
      .getByTestId("catalog-metalcraft-task-strip")
      .boundingBox();
    expect(stripBox).toBeTruthy();
    if (stripBox) {
      expect(stripBox.y).toBeLessThan(700);
    }
  });
});
