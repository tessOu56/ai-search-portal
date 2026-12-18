import { expect, test } from "@playwright/test";

import { E2E_ADMIN_TOKEN, E2E_REQUESTER_TOKEN, signIn } from "./auth";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";
async function assertNoRestrictedMetadata(
  page: import("@playwright/test").Page
) {
  const body = (await page.locator("body").innerText()).toLowerCase();
  expect(body).not.toMatch(/classification:\s*confidential/);
  expect(body).not.toMatch(/classification:\s*pii/);
  await expect(
    page.getByRole("link", {
      name: /dim_customer_profile|tbl-customer-profile/i,
    })
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: /fact_orders/i })).toHaveCount(0);
  await expect(page.getByTestId("catalog-knowledge-section")).toHaveCount(0);
}

test.describe("permission scope isolation (public catalog)", () => {
  test("anonymous /search?scope=public hides enterprise metadata", async ({
    page,
  }) => {
    await page.goto(`/search?q=customer_profile&scope=public&${PACK}`, {
      waitUntil: WAIT,
    });
    await expect(page.getByTestId("catalog-scope-transparency")).toBeVisible();
    await assertNoRestrictedMetadata(page);
  });

  test("anonymous /embed/search?scope=public hides enterprise metadata", async ({
    page,
  }) => {
    await page.goto(`/embed/search?scope=public&${PACK}&q=orders`, {
      waitUntil: WAIT,
    });
    await expect(page.getByTestId("catalog-scope-transparency")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /\/api\/v2\/orders/i })
    ).toHaveCount(0);
    await assertNoRestrictedMetadata(page);
  });
});

test.describe("signed-in scope and governance export", () => {
  test("requester sees wider catalog scope and can export own applications", async ({
    page,
  }) => {
    await signIn(page, E2E_REQUESTER_TOKEN);
    await page.goto(`/catalog-search?q=orders&type=API&${PACK}`, {
      waitUntil: WAIT,
    });
    await expect(page.getByTestId("catalog-scope-transparency")).toBeVisible();
    await expect(
      page
        .getByRole("link", {
          name: /\/api\/v2\/orders|fact_orders|tbl-orders/i,
        })
        .first()
    ).toBeVisible({ timeout: 30_000 });

    await page.goto("/my-apis?sessionRole=requester", { waitUntil: WAIT });
    await expect(page.getByTestId("governance-export-access")).toBeVisible();
    const exportRes = await page.request.get(
      "/api/metadata/access-requests?format=json",
      { headers: { Authorization: `Bearer ${E2E_REQUESTER_TOKEN}` } }
    );
    expect(exportRes.status()).toBe(200);
    expect(exportRes.headers()["content-disposition"] ?? "").toContain(
      "attachment"
    );
  });

  test("admin audit export requires admin and returns CSV", async ({
    page,
  }) => {
    await signIn(page, E2E_ADMIN_TOKEN);
    await page.goto("/access-requests/audit", { waitUntil: WAIT });
    await expect(page.getByTestId("governance-export-audit")).toBeVisible();
    const csvRes = await page.request.get("/api/audit?format=csv&limit=5", {
      headers: { Authorization: `Bearer ${E2E_ADMIN_TOKEN}` },
    });
    expect(csvRes.status()).toBe(200);
    const csv = await csvRes.text();
    expect(csv.startsWith("id,at,action")).toBe(true);
  });
});
