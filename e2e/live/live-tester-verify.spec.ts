/**
 * Live Metalcraft tester verification (production Workers).
 * Run: pnpm exec playwright test -c playwright.live.config.ts
 */
import fs from "node:fs";

import { expect, test } from "@playwright/test";

import {
  askInChat,
  demoLogin,
  screenshotStep,
  waitForHydration,
} from "./live-helpers";

const ARTIFACT_REPORT = "/opt/cursor/artifacts/live-tester-report.json";

type ScenarioResult = {
  id: string;
  pass: boolean;
  notes: string;
  screenshots: string[];
};

const results: ScenarioResult[] = [];

function record(
  id: string,
  pass: boolean,
  notes: string,
  screenshots: string[]
) {
  results.push({ id, pass, notes, screenshots });
}

test.afterAll(() => {
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  fs.writeFileSync(
    ARTIFACT_REPORT,
    JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2)
  );
});

test.describe("live Metalcraft tester scenarios", () => {
  test("(a) lunar_invoice_shadow_742 — catalog zh-TW + chat en", async ({
    page,
  }) => {
    const shots: string[] = [];
    await page.goto("/catalog-search?q=lunar_invoice_shadow_742&scope=public", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(page);
    shots.push(await screenshotStep(page, "a-catalog-zhtw-not-found"));
    const notFound = page.getByTestId(
      "catalog-enterprise-state-asset-not-found"
    );
    await expect(notFound).toBeVisible();
    const notFoundText = await notFound.innerText();
    const scopeBar = page.getByTestId("query-scope-bar");
    await expect(scopeBar).toBeVisible();
    const hasScope = /public|公開/i.test(
      notFoundText + (await scopeBar.innerText())
    );
    const related = page.getByTestId("catalog-related-suggestions");
    const relatedCount = await related.count();

    await demoLogin(page, "requester");
    await askInChat(page, "lunar_invoice_shadow_742");
    shots.push(await screenshotStep(page, "a-chat-en-not-found"));
    const turn = page.getByTestId("assistant-turn").first();
    const turnText = await turn.innerText();
    const pass =
      hasScope &&
      /not found|找不到/i.test(notFoundText + turnText) &&
      /scope|範圍|public/i.test(notFoundText + turnText);
    record(
      "a-not-found-scope",
      pass,
      `catalog: ${notFoundText.slice(0, 120)}; chat: ${turnText.slice(0, 120)}; relatedSuggestions=${relatedCount}`,
      shots
    );
    expect(pass).toBeTruthy();
  });

  test("(b) data-value orders yesterday zh-TW + en", async ({ page }) => {
    const shots: string[] = [];
    await demoLogin(page, "requester");

    await askInChat(page, "昨天有幾筆訂單");
    shots.push(await screenshotStep(page, "b-chat-zhtw-orders-yesterday"));
    const zhTurn = await page.getByTestId("assistant-turn").first().innerText();
    const zhPass =
      /目錄|catalog|warehouse|資料倉|metric|指標|sample|示範|合成/i.test(
        zhTurn
      ) && /訂單|orders/i.test(zhTurn);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    await askInChat(page, "how many orders yesterday");
    shots.push(await screenshotStep(page, "b-chat-en-orders-yesterday"));
    const enTurn = await page.getByTestId("assistant-turn").first().innerText();
    const enPass =
      /catalog|warehouse|metric|sample|does not query/i.test(enTurn) &&
      /orders/i.test(enTurn);

    const pass = zhPass && enPass;
    record(
      "b-data-value-scope",
      pass,
      `zh: ${zhTurn.slice(0, 200)} | en: ${enTurn.slice(0, 200)}`,
      shots
    );
    expect(pass).toBeTruthy();
  });

  test("(c) PII marketing request — policy vs your request", async ({
    page,
  }) => {
    const shots: string[] = [];
    await demoLogin(page, "requester");
    await page.goto(
      "/metadata/tbl-customer-profile?purpose=marketing&role=analyst",
      { waitUntil: "domcontentloaded" }
    );
    await waitForHydration(page);
    shots.push(await screenshotStep(page, "c-pii-before-request"));
    const policyBlock = page.getByTestId("access-policy-vs-request");
    await expect(policyBlock).toBeVisible();

    const requestCta = page
      .getByRole("link", {
        name: /marketing|行銷/i,
      })
      .first();
    if ((await page.getByTestId("access-view-pending-request").count()) === 0) {
      await requestCta.click();
      await expect(page).toHaveURL(/confirm=1/);
      await page.getByRole("button", { name: /Confirm|確認/i }).click();
      await expect(page.getByRole("status")).toContainText(/pending/i, {
        timeout: 30_000,
      });
    }

    await page.goto(
      "/metadata/tbl-customer-profile?purpose=marketing&role=analyst",
      { waitUntil: "domcontentloaded" }
    );
    await waitForHydration(page);
    shots.push(await screenshotStep(page, "c-pii-after-pending-marketing"));
    const pendingBtn = page.getByTestId("access-view-pending-request");
    await expect(pendingBtn).toBeVisible();
    const blockText = await policyBlock.innerText();

    await page.goto(
      "/metadata/tbl-customer-profile?purpose=operations&role=analyst",
      { waitUntil: "domcontentloaded" }
    );
    await waitForHydration(page);
    shots.push(await screenshotStep(page, "c-pii-operations-cta"));
    const opsCta = page
      .getByRole("link", {
        name: /operations|營運/i,
      })
      .first();
    await expect(opsCta).toBeVisible();

    const pass =
      /rule|規則|needs review|需審核/i.test(blockText) &&
      /your request|你的申請|pending|待審/i.test(blockText);
    record("c-policy-vs-request", pass, blockText.slice(0, 300), shots);
    expect(pass).toBeTruthy();
  });

  test("(d) access review nav and reviewer flow", async ({ browser }) => {
    const shots: string[] = [];
    const anon = await browser.newContext();
    const anonPage = await anon.newPage();
    await anonPage.goto("/", { waitUntil: "domcontentloaded" });
    await waitForHydration(anonPage);
    const reviewLink = anonPage.getByRole("link", {
      name: /access review|申請審核/i,
    });
    const navHidden = (await reviewLink.count()) === 0;
    await anonPage.goto("/access-requests/review", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(anonPage);
    shots.push(await screenshotStep(anonPage, "d-anon-review-denied"));
    await expect(anonPage.getByTestId("access-review-denied")).toBeVisible();
    await anon.close();

    const reqCtx = await browser.newContext();
    const reqPage = await reqCtx.newPage();
    await demoLogin(reqPage, "requester");
    await reqPage.goto(
      "/metadata/tbl-customer-profile?purpose=operations&role=analyst",
      { waitUntil: "domcontentloaded" }
    );
    await waitForHydration(reqPage);
    if (
      (await reqPage.getByTestId("access-view-pending-request").count()) === 0
    ) {
      await reqPage
        .getByRole("link", { name: /operations|營運/i })
        .first()
        .click();
      await reqPage.getByRole("button", { name: /Confirm|確認/i }).click();
      await expect(reqPage.getByRole("status")).toContainText(/pending/i);
    }
    await reqCtx.close();

    const revCtx = await browser.newContext();
    const revPage = await revCtx.newPage();
    await demoLogin(revPage, "reviewer");
    await revPage.goto("/access-requests/review?sessionRole=owner", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(revPage);
    shots.push(await screenshotStep(revPage, "d-reviewer-queue"));
    const pendingRows = revPage.getByText(/pending_approval|待審/i);
    const hasPending = (await pendingRows.count()) > 0;
    if (!hasPending) {
      shots.push(await screenshotStep(revPage, "d-reviewer-empty"));
      await expect(
        revPage.getByTestId("access-review-empty-state")
      ).toBeVisible();
    } else {
      const opsCard = revPage
        .getByTestId("access-review-card")
        .filter({ hasText: /operations|營運/i });
      if ((await opsCard.count()) > 0) {
        await opsCard
          .getByTestId("access-review-approve-operations")
          .first()
          .click();
      } else {
        await demoLogin(revPage, "admin");
        await revPage.goto("/access-requests/review?sessionRole=owner", {
          waitUntil: "domcontentloaded",
        });
        await waitForHydration(revPage);
        await revPage
          .getByTestId("access-review-approve-marketing")
          .first()
          .click();
      }
      await expect(revPage.getByRole("status").first()).toContainText(
        /approved|核准|pending_approval → approved/i,
        { timeout: 30_000 }
      );
      shots.push(await screenshotStep(revPage, "d-reviewer-approved"));
    }
    await revCtx.close();

    const pass = navHidden;
    record(
      "d-access-review",
      pass,
      `anonNavHidden=${navHidden}; hasPending=${hasPending}; reviewerQueueChecked=true`,
      shots
    );
    expect(pass).toBeTruthy();
  });

  test("(e) anonymous public scope vs signed-in", async ({ browser }) => {
    const shots: string[] = [];
    const anonCtx = await browser.newContext();
    const anon = await anonCtx.newPage();
    await anon.goto("/metadata?pack=metalcraft-studio", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(anon);
    shots.push(await screenshotStep(anon, "e-anon-metadata"));
    const anonScope = await anon.getByTestId("query-scope-bar").innerText();
    const anonRows = await anon.locator("table tbody tr").count();
    await anonCtx.close();

    const signedCtx = await browser.newContext();
    const signed = await signedCtx.newPage();
    await demoLogin(signed, "requester");
    await signed.goto("/metadata?pack=metalcraft-studio", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(signed);
    shots.push(await screenshotStep(signed, "e-signed-metadata"));
    const signedScope = await signed.getByTestId("query-scope-bar").innerText();
    const signedRows = await signed.locator("table tbody tr").count();

    await signed.goto("/en/search?q=orders&scope=public", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(signed);
    shots.push(await screenshotStep(signed, "e-en-search-scope"));
    const enHtmlLang = await signed.locator("html").getAttribute("lang");

    await signedCtx.close();

    const pass =
      /public|公開/i.test(anonScope) &&
      signedRows >= anonRows &&
      !/訪客|guest|anonymous/i.test(signedScope) &&
      enHtmlLang === "en";
    record(
      "e-query-scope-tiers",
      pass,
      `anon rows=${anonRows} scope=${anonScope.slice(0, 80)}; signed rows=${signedRows} scope=${signedScope.slice(0, 80)}`,
      shots
    );
    expect(pass).toBeTruthy();
  });

  test("(audit) governance audit trail surface", async ({ page }) => {
    const shots: string[] = [];
    await demoLogin(page, "reviewer");
    await page.goto("/access-requests/review?sessionRole=owner", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(page);
    const opsCard = page
      .getByTestId("access-review-card")
      .filter({ hasText: /operations|營運/i })
      .first();
    if ((await opsCard.count()) > 0) {
      await opsCard.getByTestId("access-review-approve-operations").click();
      await expect(page.getByRole("status").first()).toContainText(
        /approved|核准/i,
        { timeout: 30_000 }
      );
    }

    await demoLogin(page, "admin");
    await page.goto("/access-requests/audit", {
      waitUntil: "domcontentloaded",
    });
    await waitForHydration(page);
    const hasAuditUi =
      (await page.getByTestId("audit-trail-table").count()) > 0 ||
      (await page.getByTestId("audit-trail-denied").count()) > 0;
    shots.push(await screenshotStep(page, "audit-trail-page"));
    const auditRes = await page.request.get("/api/audit?limit=10");
    const apiOk = auditRes.ok();
    const pass =
      apiOk && (await page.getByTestId("audit-trail-table").count()) > 0;
    record(
      "audit-trail-view",
      pass,
      `api=${auditRes.status()}; auditUi=${hasAuditUi}`,
      shots
    );
    if (!hasAuditUi) {
      test.info().annotations.push({
        type: "follow-up",
        description: "Implement /access-requests/audit UI",
      });
    }
    expect(pass).toBeTruthy();
  });

  test("(f) anonymous public Plinth product search", async ({ browser }) => {
    const shots: string[] = [];
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    const cases = [
      {
        id: "925",
        url: "/en/search?q=925&scope=public&pack=metalcraft-studio",
        expectId: "catalog-plinth-shop-plinth-prod-mat-1",
      },
      {
        id: "shop-catalog",
        url: "/en/search?q=Metalcraft+shop+catalog&scope=public&pack=metalcraft-studio",
        expectId: "catalog-plinth-shop-plinth-prod-exp-1",
      },
      {
        id: "product-name",
        url: "/en/search?q=%E6%8A%98%E7%B4%8B%E7%B4%94%E9%8A%80%E6%88%92%E6%8C%87&scope=public&pack=metalcraft-studio",
        expectId: "catalog-plinth-shop-plinth-prod-phy-1",
      },
    ] as const;

    let pass = true;
    const notes: string[] = [];
    for (const c of cases) {
      await page.goto(c.url, { waitUntil: "domcontentloaded" });
      await waitForHydration(page);
      shots.push(await screenshotStep(page, `f-public-${c.id}`));
      const link = page.getByTestId(c.expectId);
      const count = await link.count();
      if (count === 0) {
        pass = false;
        notes.push(`${c.id}: missing ${c.expectId}`);
        continue;
      }
      const href = await link.getAttribute("href");
      if (!href?.includes("metalcraft-storefront-eta.vercel.app/en/works/")) {
        pass = false;
        notes.push(`${c.id}: bad href ${href}`);
      }
    }
    await ctx.close();
    record("f-plinth-public-search", pass, notes.join("; ") || "ok", shots);
    expect(pass).toBeTruthy();
  });
});
