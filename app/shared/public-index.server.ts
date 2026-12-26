import { listAllMetadataSummaries } from "~/services/metadata.server";
import { getReleaseNotes } from "~/shared/release-notes.server";
import { SEO_TAGLINE_EN, SEO_TAGLINE_ZH, SITE_NAME } from "~/shared/site-brand";

export type PublicIndexPage = {
  path: string;
  title: string;
  titleZh: string;
  description: string;
  descriptionZh: string;
  lastmod?: string;
};

/**
 * Crawler / AEO index of public product pages.
 * Chat answers are mock fixtures and are not listed as indexed content.
 */
export function listPublicIndexPages(): PublicIndexPage[] {
  const notesEn = getReleaseNotes("en");
  const notesZh = getReleaseNotes("zh-TW");
  const assets = listAllMetadataSummaries();

  const staticPages: PublicIndexPage[] = [
    {
      path: "/",
      title: SITE_NAME,
      titleZh: SITE_NAME,
      description: SEO_TAGLINE_EN,
      descriptionZh: SEO_TAGLINE_ZH,
    },
    {
      path: "/en",
      title: SITE_NAME,
      titleZh: SITE_NAME,
      description: SEO_TAGLINE_EN,
      descriptionZh: SEO_TAGLINE_ZH,
    },
    {
      path: "/about",
      title: `About · ${SITE_NAME}`,
      titleZh: `關於 · ${SITE_NAME}`,
      description: SEO_TAGLINE_EN,
      descriptionZh: SEO_TAGLINE_ZH,
    },
    {
      path: "/en/about",
      title: `About · ${SITE_NAME}`,
      titleZh: `關於 · ${SITE_NAME}`,
      description: SEO_TAGLINE_EN,
      descriptionZh: SEO_TAGLINE_ZH,
    },
    {
      path: "/developers",
      title: "Developer Hub",
      titleZh: "Developer Hub",
      description:
        "Read-only API explorer with sandbox try-it for the Portal demo.",
      descriptionZh: "唯讀 API 探索與 sandbox try-it（示範用）。",
    },
    {
      path: "/catalog-search",
      title: "Catalog search",
      titleZh: "目錄搜尋",
      description:
        "Filter APIs and tables, then open an asset to request access.",
      descriptionZh: "篩選 API 與資料表，再開資產申請權限。",
    },
    {
      path: "/catalog-search/dictionary",
      title: "Catalog dictionary",
      titleZh: "目錄字典",
      description:
        "Virtualized dictionary list for catalog scroll performance.",
      descriptionZh: "虛擬化字典列表，示範目錄大量列捲動效能。",
    },
    {
      path: "/insights",
      title: "Insights (demo)",
      titleZh: "洞察（示範）",
      description: "Chart view of catalog mix and search trend (demo).",
      descriptionZh: "以圖表檢視 catalog 分布與搜尋趨勢（示範）。",
    },
    {
      path: "/vitals",
      title: "Web Vitals",
      titleZh: "Web Vitals",
      description:
        "Session LCP / INP / CLS captured in this browser — no backend required.",
      descriptionZh: "此瀏覽器工作階段的 LCP / INP / CLS，不需後端。",
    },
    {
      path: "/items",
      title: "Demo catalog: items",
      titleZh: "示範目錄：項目",
      description: "Read-only seeded catalog records.",
      descriptionZh: "唯讀的種子目錄紀錄。",
    },
    {
      path: "/dishes",
      title: "Demo catalog: dishes",
      titleZh: "示範目錄：菜餚",
      description: "Read-only dish catalog used in the food-domain demo.",
      descriptionZh: "食物領域示範用的唯讀菜餚目錄。",
    },
    {
      path: "/recipes",
      title: "Demo catalog: recipes",
      titleZh: "示範目錄：食譜",
      description: "Read-only recipe catalog used in the food-domain demo.",
      descriptionZh: "食物領域示範用的唯讀食譜目錄。",
    },
    {
      path: "/case-study/search-timeout",
      title: "Case study · Search timeout",
      titleZh: "案例：搜尋逾時",
      description:
        "Cross-layer debugging narrative for catalog search timeouts.",
      descriptionZh: "目錄搜尋逾時的跨層除錯敘事。",
    },
    {
      path: "/metadata",
      title: "Data assets",
      titleZh: "資料資產",
      description:
        "Policy-driven asset list with owner, classification, and lineage.",
      descriptionZh: "帶 owner、分類與血緣的資料資產清單。",
    },
    {
      path: "/release-notes",
      title: "Release notes",
      titleZh: "版本說明",
      description: "Version summaries and commits for users and AI context.",
      descriptionZh: "各版本更新摘要與 commits，供使用者與 AI 參考。",
    },
  ];

  const notesZhByVersion = new Map(
    notesZh.map((note) => [note.version, note.summary])
  );
  const notePages: PublicIndexPage[] = notesEn.map((n) => ({
    path: `/release-notes/${n.version}`,
    title: `v${n.version}`,
    titleZh: `v${n.version}`,
    description: n.summary,
    descriptionZh: notesZhByVersion.get(n.version) ?? n.summary,
    lastmod: n.date,
  }));

  const assetPages: PublicIndexPage[] = assets.map((asset) => ({
    path: `/metadata/${asset.id}`,
    title: asset.name,
    titleZh: asset.name,
    description: asset.description,
    descriptionZh: asset.description,
    lastmod: asset.updatedAt,
  }));

  return [...staticPages, ...notePages, ...assetPages];
}
