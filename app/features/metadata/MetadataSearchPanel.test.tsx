import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { MetadataKnowledgeHit } from "./metadata-knowledge";
import {
  MetadataSearchPanel,
  type MetadataSearchViewModel,
} from "./MetadataSearchPanel";

vi.mock("react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: {
    to: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  Form: ({
    children,
    ...props
  }: {
    children: ReactNode;
    method?: string;
    action?: string;
    className?: string;
  }) => <form {...props}>{children}</form>,
  useNavigation: () => ({ state: "idle", location: undefined }),
}));

const PACK = {
  id: "metalcraft-studio",
  name: "Enterprise analytics",
  description: "MAU demo pack",
  defaultLocale: "en",
};

const GLOSSARY_HIT: MetadataKnowledgeHit = {
  id: "term-one-off",
  kind: "glossary",
  title: "孤品 (One-off piece)",
  text: "A unique, non-reproducible piece.",
  tags: ["glossary"],
  refs: ["tbl-product"],
  facets: {
    materials: [],
    techniques: [],
    regions: [],
    classification: "auction",
    locale: "zh-TW",
    standards: [],
    productTypes: [],
    auctionEligible: false,
  },
  relatedAssets: [
    {
      id: "tbl-product",
      name: "dim_product",
      href: "/metadata/tbl-product?pack=metalcraft-studio",
    },
  ],
};

const NARRATIVE_HIT: MetadataKnowledgeHit = {
  ...GLOSSARY_HIT,
  id: "narr-material",
  kind: "narrative",
  title: "Material notes",
  text: "A longer narrative that should stay visually clamped in the result list.",
  relatedAssets: [],
};

function model(
  partial: Partial<MetadataSearchViewModel> = {}
): MetadataSearchViewModel {
  return {
    query: "孤品",
    activePackId: PACK.id,
    packs: [PACK],
    results: [],
    pagination: { page: 1, pageSize: 5, total: 0, totalPages: 0 },
    ...partial,
  };
}

describe("MetadataSearchPanel knowledge results", () => {
  it("shows glossary hits before filters so the definition is first", () => {
    render(
      <MetadataSearchPanel model={model({ knowledgeHits: [GLOSSARY_HIT] })} />
    );

    const card = screen.getByTestId("metadata-knowledge-card-term-one-off");
    const filters = screen.getByLabelText(/catalog.filters|篩選/i);
    expect(
      card.compareDocumentPosition(filters) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.getByText("A unique, non-reproducible piece.")).toBeTruthy();
    expect(
      screen.getByText("A unique, non-reproducible piece.").className
    ).not.toMatch(/line-clamp/);
  });

  it("opens the related asset from the glossary card", () => {
    render(
      <MetadataSearchPanel model={model({ knowledgeHits: [GLOSSARY_HIT] })} />
    );

    expect(
      screen.getByTestId("metadata-glossary-assets-term-one-off")
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "dim_product" })).toHaveAttribute(
      "href",
      "/metadata/tbl-product?pack=metalcraft-studio"
    );
    expect(
      screen.getByRole("link", { name: /孤品 \(One-off piece\)/ })
    ).toHaveAttribute("href", expect.stringContaining("/metadata?"));
  });

  it("hides the knowledge section when the search has no hits", () => {
    render(<MetadataSearchPanel model={model({ query: "customer" })} />);
    expect(
      screen.queryByTestId("metadata-knowledge-card-term-one-off")
    ).toBeNull();
    expect(screen.queryByText(/metadata.knowledge.title/i)).toBeNull();
  });

  it("keeps narrative snippets clamped and skips related-asset links", () => {
    render(
      <MetadataSearchPanel model={model({ knowledgeHits: [NARRATIVE_HIT] })} />
    );
    expect(
      screen.getByText(
        "A longer narrative that should stay visually clamped in the result list."
      ).className
    ).toMatch(/line-clamp-2/);
    expect(
      screen.queryByTestId("metadata-glossary-assets-narr-material")
    ).toBeNull();
  });

  it("points empty asset results at the glossary when only knowledge hits matched", () => {
    render(
      <MetadataSearchPanel model={model({ knowledgeHits: [GLOSSARY_HIT] })} />
    );
    expect(screen.getByText(/metadata.knowledge.assetsEmpty/i)).toBeTruthy();
    expect(screen.queryByText(/metadata.empty/i)).toBeNull();
  });
});
