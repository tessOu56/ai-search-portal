import { describe, expect, it } from "vitest";

import {
  buildMetadataDetailHrefFromCatalog,
  buildReturnToCatalogHref,
  readCatalogReturnContext,
} from "./catalog-return-context";

describe("catalog return context", () => {
  it("round-trips catalog search state through metadata links", () => {
    const href = buildMetadataDetailHrefFromCatalog(
      "agg-daily-orders-summary",
      {
        q: "每日訂單",
        type: "Table",
        pack: "metalcraft-studio",
        page: 1,
        task: "daily-orders",
        audience: "external-partners",
      }
    );
    expect(href).toContain("pack=metalcraft-studio");
    expect(href).toContain("catQ=");
    expect(href).toContain("catTask=daily-orders");
    expect(href).toContain("catAudience=external-partners");
    const sp = new URLSearchParams(href.split("?")[1]);
    const back = buildReturnToCatalogHref(sp, "metalcraft-studio");
    expect(back).toContain("q=");
    expect(back).toContain("pack=metalcraft-studio");
    expect(back).toContain("type=Table");
    expect(back).toContain("task=daily-orders");
    expect(back).toContain("audience=external-partners");
    expect(readCatalogReturnContext(sp)?.q).toBe("每日訂單");
    expect(readCatalogReturnContext(sp)?.task).toBe("daily-orders");
  });

  it("preserves AI fallback intent when returning from a detail page", () => {
    const href = buildMetadataDetailHrefFromCatalog(
      "agg-daily-orders-summary",
      {
        q: "Which datasets contain PII?",
        pack: "metalcraft-studio",
        intent: "ai-fallback",
      }
    );
    expect(href).toContain("catIntent=ai-fallback");
    const sp = new URLSearchParams(href.split("?")[1]);
    expect(readCatalogReturnContext(sp)?.intent).toBe("ai-fallback");
    const back = buildReturnToCatalogHref(sp, "metalcraft-studio");
    expect(back).toContain("intent=ai-fallback");
    expect(back).toContain("q=");
  });
});
