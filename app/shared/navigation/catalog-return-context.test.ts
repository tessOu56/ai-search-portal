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
      }
    );
    expect(href).toContain("pack=metalcraft-studio");
    expect(href).toContain("catQ=");
    const sp = new URLSearchParams(href.split("?")[1]);
    const back = buildReturnToCatalogHref(sp, "metalcraft-studio");
    expect(back).toContain("q=");
    expect(back).toContain("pack=metalcraft-studio");
    expect(back).toContain("type=Table");
    expect(readCatalogReturnContext(sp)?.q).toBe("每日訂單");
  });
});
