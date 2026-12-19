import { describe, expect, it } from "vitest";

import { buildKnowledgeChunkHref } from "./knowledge-deeplink";

const PACK_ID = "metalcraft-studio";

describe("buildKnowledgeChunkHref", () => {
  it("glossary terms open metadata search for the term, where related assets are listed", () => {
    const href = buildKnowledgeChunkHref(
      {
        id: "term-mau",
        title: "MAU",
        kind: "glossary",
        refs: ["tbl-customer-profile", "dash-orders"],
      },
      "metalcraft-studio"
    );
    expect(href).toContain("/metadata?");
    expect(href).toContain("q=MAU");
    expect(href).toContain("pack=metalcraft-studio");
    expect(href).not.toContain("tbl-customer-profile");
  });

  it("non-glossary chunks with asset refs link to the asset", () => {
    expect(
      buildKnowledgeChunkHref(
        {
          id: "narr-dim",
          title: "Material dimension",
          kind: "narrative",
          refs: ["dim-material"],
        },
        PACK_ID
      )
    ).toBe(`/metadata/dim-material?pack=${PACK_ID}`);
  });

  it("uses catalog facet URL when no asset ref", () => {
    const href = buildKnowledgeChunkHref(
      {
        id: "narr-18k",
        title: "18K",
        kind: "narrative",
        refs: [],
        facets: { materials: ["gold"], standards: ["18K"] },
      },
      PACK_ID,
      "manual"
    );
    expect(href).toContain("/catalog-search?");
    expect(href).toContain("standard=18K");
  });

  it("carries commerce facets on catalog deep links", () => {
    const href = buildKnowledgeChunkHref(
      {
        id: "narr-prod-phy-2",
        title: "潮汐銅手鐲",
        kind: "narrative",
        refs: ["prod-phy-2"],
        facets: {
          materials: ["copper"],
          productTypes: ["physical"],
          auctionEligible: true,
        },
      },
      PACK_ID,
      "manual"
    );
    expect(href).toContain("productType=physical");
    expect(href).toContain("auctionEligible=true");
  });
});
