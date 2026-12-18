import { expect, test } from "@playwright/test";

test.describe("Search timeout case study", () => {
  test("page loads harness artifact and footer link resolves", async ({
    page,
  }) => {
    await page.goto("/case-study/search-timeout");
    await expect(
      page.getByRole("heading", { name: "Search timeout incident" })
    ).toBeVisible();
    await expect(page.getByText("before_fix")).toBeVisible();
    await expect(page.getByText("after_fix")).toBeVisible();
    await expect(
      page.getByText("content/case-studies/search-timeout-incident.json")
    ).toBeVisible();

    await page.goto("/");
    const link = page.getByTestId("footer-case-study-search-timeout");
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/case-study\/search-timeout/);
  });
});
