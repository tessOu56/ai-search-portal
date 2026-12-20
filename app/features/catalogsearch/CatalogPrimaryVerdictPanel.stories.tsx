import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

import zhTW from "~/shared/i18n/translations/zh-TW.json";

import type { CatalogPrimaryVerdict } from "./catalog-primary-verdict";
import type { CatalogSearchViewModel } from "./catalog-search.types";
import { CatalogPrimaryVerdictPanel } from "./CatalogPrimaryVerdictPanel";

const translations = new Map(Object.entries(zhTW as Record<string, string>));

function t(key: string, vars?: Record<string, string>): string {
  let value = translations.get(key) ?? key;
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.replaceAll(`{${name}}`, replacement);
    }
  }
  return value;
}

function model(query: string): CatalogSearchViewModel {
  return {
    phase: "hybrid",
    query,
    filters: [],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    sourceCounts: { metadata: 0, catalog: 0, knowledge: 0, plinth: 0 },
    packId: "metalcraft-studio",
  };
}

const meta = {
  title: "Catalog/Primary verdict",
  component: CatalogPrimaryVerdictPanel,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof CatalogPrimaryVerdictPanel>;

export default meta;

type Story = StoryObj<typeof CatalogPrimaryVerdictPanel>;

function verdictStory(verdict: CatalogPrimaryVerdict, query: string): Story {
  return {
    args: {
      verdict,
      model: model(query),
      t,
    },
  };
}

export const Accessible: Story = verdictStory(
  { kind: "accessible", usableCount: 1 },
  "我要做每日訂單報表"
);

export const RestrictedFound: Story = verdictStory(
  {
    kind: "restricted_found",
    restrictedCount: 1,
    headlineAssetName: "fact_orders",
    assetId: "tbl-orders",
  },
  "fact_orders"
);

export const RelatedDocsOnly: Story = verdictStory(
  { kind: "related_docs_only", documentCount: 2, query: "fulfillment" },
  "fulfillment"
);

export const Empty: Story = verdictStory(
  { kind: "empty", query: "lunar_invoice_shadow_742" },
  "lunar_invoice_shadow_742"
);
