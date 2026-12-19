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

  it("sanitizes nx-playground eventId and reads officialUrl", () => {
    const params = parseCatalogSearchRequest(
      new URLSearchParams(
        "source=nx-playground&eventSource=nact-tokyo&eventId=event_ext_nact_shojo_manga&eventLocale=en&officialUrl=https%3A%2F%2Fwww.nact.jp%2Fexhibition_special%2F2026%2Fshojomanga%2F"
      )
    );
    expect(params.nxEventId).toBe("event_ext_nact_shojo_manga");
    expect(params.nxEventLocale).toBe("en");
    expect(params.nxOfficialUrl).toBe(
      "https://www.nact.jp/exhibition_special/2026/shojomanga/"
    );
  });

  it("defaults orders-integrate journey to external-partners audience", () => {
    const params = parseCatalogSearchRequest(
      new URLSearchParams(
        "q=orders&type=API&pack=metalcraft-studio&task=orders-integrate"
      )
    );
    expect(params.journeyTask).toBe("orders-integrate");
    expect(params.portalAudience).toBe("external-partners");
  });

  it("drops invalid nx-playground eventId", () => {
    const params = parseCatalogSearchRequest(
      new URLSearchParams(
        "source=nx-playground&eventSource=nact-tokyo&eventId=bad%20id"
      )
    );
    expect(params.nxEventId).toBeUndefined();
  });
});
