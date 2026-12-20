import { describe, expect, it } from "vitest";

import { loadMetadataKnowledgeHits } from "./metadata-knowledge.server";

describe("loadMetadataKnowledgeHits", () => {
  it("returns the glossary term and related assets for a plain term query", () => {
    const hits = loadMetadataKnowledgeHits({
      query: "孤品 (One-off piece)",
      packId: "metalcraft-studio",
    });
    const term = hits.find((hit) => hit.id === "term-one-off");
    expect(term?.kind).toBe("glossary");
    expect(term?.text).toMatch(/non-reproducible|孤品/);
    expect(term?.relatedAssets.map((asset) => asset.id)).toEqual([
      "tbl-product",
      "tbl-auction-bid",
    ]);
    expect(term?.relatedAssets[0]?.href).toContain("/metadata/tbl-product");
  });

  it("finds the same glossary term from the plain query 孤品", () => {
    const hits = loadMetadataKnowledgeHits({
      query: "孤品",
      packId: "metalcraft-studio",
    });
    const term = hits.find((hit) => hit.id === "term-one-off");
    expect(term?.kind).toBe("glossary");
    expect(term?.relatedAssets.map((asset) => asset.id)).toEqual([
      "tbl-product",
      "tbl-auction-bid",
    ]);
    expect(term?.relatedAssets[0]?.href).toBe(
      "/metadata/tbl-product?pack=metalcraft-studio"
    );
  });

  it("stays empty when metadata search has no query and no industry facet", () => {
    expect(
      loadMetadataKnowledgeHits({
        query: "  ",
        packId: "metalcraft-studio",
      })
    ).toEqual([]);
  });
});
