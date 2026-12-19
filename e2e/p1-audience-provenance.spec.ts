import { expect, test } from "@playwright/test";

const WAIT = "domcontentloaded";
const PACK = "pack=metalcraft-studio";
const NX_SHORTCUT = "nx-playground-event-source-shortcut";

const NX_MUSEUM_COLLECTORS = [
  {
    id: "tfam-official",
    displayEn: "Taipei Fine Arts Museum",
    officialHost: "tfam.museum",
  },
  {
    id: "nact-tokyo",
    displayEn: "The National Art Center, Tokyo",
    officialHost: "nact.jp",
  },
  {
    id: "huashan1914",
    displayEn: "Huashan 1914 Creative Park",
    officialHost: "huashan1914.com",
  },
  {
    id: "songshanculturalpark",
    displayEn: "Songshan Cultural and Creative Park",
    officialHost: "songshanculturalpark.org",
  },
  {
    id: "mori-art-museum",
    displayEn: "Mori Art Museum",
    officialHost: "mori.art.museum",
  },
  {
    id: "teien-art-museum",
    displayEn: "Tokyo Metropolitan Teien Art Museum",
    officialHost: "teien-art-museum.ne.jp",
  },
  {
    id: "mot-tokyo",
    displayEn: "Museum of Contemporary Art Tokyo",
    officialHost: "mot-art-museum.jp",
  },
  {
    id: "2121-design-sight",
    displayEn: "21_21 DESIGN SIGHT",
    officialHost: "2121designsight.jp",
  },
] as const;

test.describe("P1 audience split and provenance shortcuts", () => {
  test("internal vs external audience tabs on catalog entry", async ({
    page,
  }) => {
    await page.goto(`/catalog-search?${PACK}&task=daily-orders`, {
      waitUntil: WAIT,
    });
    await expect(page.getByTestId("catalog-portal-audience-entry")).toBeVisible(
      {
        timeout: 30_000,
      }
    );
    await expect(
      page.getByTestId("catalog-audience-internal-ops")
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByTestId("catalog-audience-agg-daily-orders")
    ).toBeVisible();
    await page.getByTestId("catalog-audience-external-partners").click();
    await expect(page).toHaveURL(/audience=external-partners/);
    await expect(
      page.getByTestId("catalog-audience-external-panel")
    ).toBeVisible();
    await expect(page.getByTestId("catalog-audience-api-sample")).toContainText(
      "MC-DEMO-7F3A"
    );
  });

  test("Plinth productId direct datasource shortcut prod-phy-18", async ({
    page,
  }) => {
    await page.goto(
      `/catalog-search?source=plinth&productId=prod-phy-18&scope=public&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(
      page.getByTestId("plinth-product-datasource-shortcut")
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByTestId("catalog-plinth-shop-plinth-prod-phy-18")
    ).toBeVisible();
    await expect(
      page.getByTestId("plinth-shortcut-back-plinth")
    ).toHaveAttribute("href", /\/works\/prod-phy-18/);
    await expect(page.getByTestId("plinth-freshness-value")).toContainText(
      /示範資料快照|Demo data snapshot/
    );
  });

  test("unmapped Plinth productId shows unsynced notice not empty search", async ({
    page,
  }) => {
    await page.goto(
      `/catalog-search?source=plinth&productId=non-existent-id&scope=public&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(
      page.getByTestId("plinth-product-unsynced-notice")
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("plinth-public-not-found")).toHaveCount(0);
  });

  test("unmapped Plinth prod-exp-2 shows unsynced notice", async ({ page }) => {
    await page.goto(
      `/catalog-search?source=plinth&productId=prod-exp-2&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(
      page.getByTestId("plinth-product-unsynced-notice")
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("plinth-public-not-found")).toHaveCount(0);
  });

  test("nx-playground eventLocale zh-TW renders Traditional Chinese provenance", async ({
    page,
  }) => {
    const officialUrl = encodeURIComponent(
      "https://nact.jp/exhibition_special/2026/shojomanga/"
    );
    await page.goto(
      `/catalog-search?source=nx-playground&eventSource=nact-tokyo&scope=public&eventId=event_ext_nact_shojo_manga&officialUrl=${officialUrl}&eventLocale=zh-TW&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(page.getByTestId(NX_SHORTCUT)).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId(NX_SHORTCUT)).toContainText("國立新美術館");
    await expect(page.getByTestId(NX_SHORTCUT)).toContainText("示範資料快照");
  });

  test("nx-playground eventSource nact-tokyo provenance shortcut", async ({
    page,
  }) => {
    const officialUrl = encodeURIComponent(
      "https://www.nact.jp/exhibition_special/2026/shojomanga/"
    );
    await page.goto(
      `/catalog-search?source=nx-playground&eventSource=nact-tokyo&scope=public&eventId=event_ext_nact_shojo_manga&officialUrl=${officialUrl}&${PACK}`,
      { waitUntil: WAIT }
    );
    await expect(page.getByTestId(NX_SHORTCUT)).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId(NX_SHORTCUT)).toContainText(
      "The National Art Center, Tokyo"
    );
    await expect(page.getByTestId(NX_SHORTCUT)).not.toContainText(
      "National Theatre"
    );
    await expect(
      page.getByTestId("nx-playground-official-page-link")
    ).toHaveAttribute(
      "href",
      "https://www.nact.jp/exhibition_special/2026/shojomanga/"
    );
    await expect(
      page.getByTestId("nx-playground-freshness-value")
    ).toContainText(/示範資料快照|Demo data snapshot/);
    await expect(
      page.getByTestId("nx-playground-back-event-portal")
    ).toHaveAttribute("href", /\/zh-TW\/events\/event_ext_nact_shojo_manga/);
  });

  for (const collector of NX_MUSEUM_COLLECTORS) {
    test(`nx-playground collector ${collector.id} renders venue name and official URL`, async ({
      page,
    }) => {
      await page.goto(
        `/en/search?source=nx-playground&eventSource=${collector.id}&scope=public&${PACK}`,
        { waitUntil: WAIT }
      );
      await expect(page.getByTestId(NX_SHORTCUT)).toBeVisible({
        timeout: 30_000,
      });
      await expect(page.getByTestId(NX_SHORTCUT)).toContainText(
        collector.displayEn
      );
      const officialHref = await page
        .getByTestId("nx-playground-official-page-link")
        .getAttribute("href");
      expect(officialHref ?? "").toContain(collector.officialHost);
    });
  }
});
