import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useMemo } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, within } from "storybook/test";

import { I18nProvider } from "~/shared/i18n/context";
import zhTW from "~/shared/i18n/translations/zh-TW.json";

import type {
  CatalogApiRow,
  CatalogSearchViewModel,
} from "./catalog-search.types";
import { CatalogSearchPanel } from "./CatalogSearchPanel";

const translations = zhTW as Record<string, string>;

function CatalogStoryRouter({ children }: { children: ReactNode }) {
  const router = useMemo(
    () =>
      createMemoryRouter(
        [
          {
            id: "root",
            path: "/",
            loader: () => ({
              demoLoginEnabled: false,
              sessionAuthRole: null,
            }),
            HydrateFallback: () => null,
            children: [
              {
                path: "catalog-search",
                element: children,
              },
            ],
          },
        ],
        { initialEntries: ["/catalog-search"] }
      ),
    [children]
  );
  return <RouterProvider router={router} />;
}

const FILTERS: CatalogSearchViewModel["filters"] = [
  {
    id: "filter_type",
    label: "Type",
    options: [
      { value: "API", label: "API" },
      { value: "Dataset", label: "Dataset" },
      { value: "Table", label: "Table" },
      { value: "Dashboard", label: "Dashboard" },
    ],
  },
  {
    id: "access",
    label: "Access",
    options: [
      { value: "public", label: "Public" },
      { value: "restricted", label: "Restricted" },
    ],
  },
];

/** Same catalog placeholder rows as `catalog-search.server.ts` PLACEHOLDER_RESULTS. */
const PLACEHOLDER_ROWS: CatalogApiRow[] = [
  {
    id: "api-001",
    name: "GET /dictionary/search",
    description: "Catalog search endpoint (mock row)",
    itemType: "API",
    source: "catalog",
  },
  {
    id: "api-002",
    name: "GET /maisy/short_chat_with_mindmap",
    description: "Maisy short chat (mock row)",
    itemType: "API",
    source: "catalog",
  },
  {
    id: "api-003",
    name: "GET /datasets/public",
    description: "Public dataset listing (mock row)",
    itemType: "Dataset",
    source: "catalog",
  },
];

/** scenario-lab `asset-overflow` — existing long-name fixture. */
const OVERFLOW_ROW: CatalogApiRow = {
  id: "asset-overflow",
  name: "very_long_name_asset_targeting_truncation_and_wrapping_behaviour_in_list_rows_cards_and_detail_headers_0123456789",
  description:
    "SCENARIO: overflow — extremely long name, long description, and many tags to exercise truncation, wrapping, and layout resilience. 這段描述刻意寫得非常長，混合中英文與數字 1234567890，並且不含換行，以測試卡片、列表列與詳情頁標頭在極端內容長度下的斷行與省略行為是否仍然可讀且不破版。",
  itemType: "Table",
  source: "metadata",
  owner:
    "scenario-lab-with-a-very-long-owner-address@example-subdomain.example.com",
  classification: "internal",
  updatedAt: "2026-07-14T00:00:00.000Z",
  detailHref: "/metadata/asset-overflow?pack=scenario-lab",
};

function model(
  partial: Partial<CatalogSearchViewModel>
): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query: "",
    filters: FILTERS,
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    sourceCounts: { metadata: 0, catalog: 0, knowledge: 0, plinth: 0 },
    packId: "metalcraft-studio",
    ...partial,
  };
}

function withResults(
  rows: CatalogApiRow[],
  query: string
): CatalogSearchViewModel {
  const catalog = rows.filter((row) => row.source === "catalog").length;
  const metadata = rows.filter((row) => row.source === "metadata").length;
  return model({
    query,
    results: rows,
    pagination: {
      page: 1,
      pageSize: 5,
      total: rows.length,
      totalPages: 1,
    },
    sourceCounts: { metadata, catalog, knowledge: 0, plinth: 0 },
  });
}

const meta = {
  title: "Catalog/Search panel",
  component: CatalogSearchPanel,
  decorators: [
    (Story) => (
      <I18nProvider locale="zh-TW" translations={translations}>
        <CatalogStoryRouter>
          <div data-app="portal" className="bg-background text-foreground">
            <Story />
          </div>
        </CatalogStoryRouter>
      </I18nProvider>
    ),
  ],
} satisfies Meta<typeof CatalogSearchPanel>;

export default meta;

type Story = StoryObj<typeof CatalogSearchPanel>;

export const EmptyResult: Story = {
  args: {
    model: model({
      query: "lunar_invoice_shadow_742",
      enterpriseCatalogState: {
        kind: "asset_not_found",
        query: "lunar_invoice_shadow_742",
      },
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId("catalog-verdict-empty")).toBeVisible();
    await expect(
      canvas.getByText("查無符合的資產", { exact: false })
    ).toBeVisible();
    await expect(
      canvas.getAllByText("lunar_invoice_shadow_742", { exact: false }).length
    ).toBeGreaterThan(0);
    await expect(canvas.getByText("沒有符合的資產或目錄列。")).toBeVisible();
  },
};

export const ErrorState: Story = {
  args: {
    model: {
      ...withResults(PLACEHOLDER_ROWS, "我要做每日訂單報表"),
      catalogExecution: { kind: "error", reason: "simulated" },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const panel = canvas.getByTestId("catalog-search-resilience-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute("data-result-state", "error");
    await expect(canvas.getByText("目錄搜尋暫時無法完成")).toBeVisible();
    await expect(canvas.getByTestId("catalog-search-retry")).toBeVisible();
    await expect(canvas.queryByTestId("catalog-verdict-empty")).toBeNull();
    await expect(
      canvas.getAllByText("GET /dictionary/search").length
    ).toBeGreaterThan(0);
  },
};

export const LongText: Story = {
  args: {
    model: withResults([OVERFLOW_ROW], "overflow"),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByTestId("catalog-result-name-asset-overflow")
    ).toHaveTextContent(OVERFLOW_ROW.name);
    await expect(
      canvas.getByTestId("catalog-result-description-asset-overflow")
    ).toHaveTextContent(OVERFLOW_ROW.description);
    await expect(canvas.getByText(OVERFLOW_ROW.owner ?? "")).toBeVisible();
    await expect(
      canvas.getByTestId("catalog-recommended-result")
    ).toBeVisible();
  },
};

export const NarrowMobile360: Story = {
  args: {
    model: withResults(PLACEHOLDER_ROWS, "dictionary"),
  },
  decorators: [
    (Story) => (
      <div
        data-testid="catalog-story-viewport-360"
        className="overflow-auto"
        style={{ width: 360 }}
      >
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = canvas.getByTestId("catalog-story-viewport-360");
    await expect(viewport).toBeVisible();
    await expect(viewport.getBoundingClientRect().width).toBe(360);
    await expect(canvas.getByTestId("catalog-search-surface")).toBeVisible();
    await expect(
      canvas.getByRole("textbox", { name: translations["catalog.search.aria"] })
    ).toBeVisible();
    await expect(
      canvas.getAllByText("GET /dictionary/search").length
    ).toBeGreaterThan(0);
    await expect(canvas.getByTestId("catalog-search-filters")).toBeVisible();
  },
};
