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
    expect(params.portalAudience).toBe("internal-ops");
  });

  it("reads nx-playground eventSource and external audience", () => {
    const params = parseCatalogSearchRequest(
      new URLSearchParams(
        "source=nx-playground&eventSource=nact-tokyo&audience=external-partners&pack=metalcraft-studio"
      )
    );
    expect(params.plinthSource).toBe("nx-playground");
    expect(params.eventSource).toBe("nact-tokyo");
    expect(params.portalAudience).toBe("external-partners");
  });
});
