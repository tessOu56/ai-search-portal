import { describe, expect, it } from "vitest";

import {
  extractCatalogKeywords,
  resolveCatalogFallbackFromQuery,
} from "./catalog-search-keywords";

describe("catalog-search-keywords", () => {
  it("maps order questions to orders keyword", () => {
    expect(extractCatalogKeywords("昨天的訂單有幾筆？我需要看訂單明細")).toBe(
      "orders"
    );
    expect(extractCatalogKeywords("Find APIs related to orders")).toBe(
      "orders"
    );
  });

  it("preserves metalcraft pack and daily-orders task for guest fallback", () => {
    const ctx = resolveCatalogFallbackFromQuery({
      query: "昨天的訂單有幾筆？",
    });
    expect(ctx.q).toBe("orders");
    expect(ctx.pack).toBe("metalcraft-studio");
    expect(ctx.task).toBe("daily-orders");
  });

  it("keeps explicit pack and task from chat context", () => {
    const ctx = resolveCatalogFallbackFromQuery({
      query: "orders status",
      packId: "metalcraft-studio",
      journeyTask: "orders-integrate",
    });
    expect(ctx.pack).toBe("metalcraft-studio");
    expect(ctx.task).toBe("orders-integrate");
  });
});
