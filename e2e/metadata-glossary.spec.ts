import { expect, test } from "@playwright/test";

/**
 * Glossary metadata journey — term definition, related assets, and handoff.
 * Assert testids, URL contract, and document order rather than locale copy.
 */

const WAIT = "domcontentloaded";
const GLOSSARY = `/metadata?q=${encodeURIComponent("孤品")}&pack=metalcraft-studio`;

async function assertNoHorizontalPageScroll(
  page: import("@playwright/test").Page
) {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(result.scrollWidth).toBeLessThanOrEqual(result.clientWidth + 1);
}

test.describe("metadata glossary search", () => {
  test("孤品 shows the glossary card before filters and opens a related asset", async ({
    page,
  }) => {
    await page.goto(GLOSSARY, { waitUntil: WAIT });
    await expect(page.getByTestId("route-error-shell")).toHaveCount(0);
    await expect(page).toHaveURL(/q=/);
    await expect(page).toHaveURL(/pack=metalcraft-studio/);

    const card = page.getByTestId("metadata-knowledge-card-term-one-off");
    await expect(card).toBeVisible({ timeout: 30_000 });
    const filters = page.getByLabel(/Filters|篩選/);
    await expect(filters).toBeVisible();

    const cardBox = await card.boundingBox();
    const filterBox = await filters.boundingBox();
    expect(cardBox).toBeTruthy();
    expect(filterBox).toBeTruthy();
    if (cardBox && filterBox) {
      expect(cardBox.y).toBeLessThan(filterBox.y);
    }

    const related = page.getByTestId("metadata-glossary-assets-term-one-off");
    await expect(related).toBeVisible();
    const product = related.getByRole("link", { name: "dim_product" });
    await expect(product).toHaveAttribute(
      "href",
      /\/metadata\/tbl-product\?pack=metalcraft-studio/
    );
    await product.click();
    await expect(page).toHaveURL(/\/metadata\/tbl-product/);
    await expect(page.getByTestId("route-error-shell")).toHaveCount(0);
  });

  test("glossary results stay within the viewport at 390px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(GLOSSARY, { waitUntil: WAIT });
    await expect(
      page.getByTestId("metadata-knowledge-card-term-one-off")
    ).toBeVisible({ timeout: 30_000 });
    await assertNoHorizontalPageScroll(page);
  });
});
