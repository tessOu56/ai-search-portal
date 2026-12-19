import { describe, expect, it } from "vitest";

import { parseCatalogSearchRequest } from "./catalog-search-request.server";

describe("parseCatalogSearchRequest", () => {
  it("reads productId and plinth source from search params", () => {
    const params = parseCatalogSearchRequest(
      new URLSearchParams(
        "source=plinth&productId=prod-phy-18&scope=public&pack=metalcraft-studio"
      )
    );
    expect(params.productId).toBe("prod-phy-18");
    expect(params.plinthSource).toBe("plinth");
    expect(params.query).toBe("");
  });
});
