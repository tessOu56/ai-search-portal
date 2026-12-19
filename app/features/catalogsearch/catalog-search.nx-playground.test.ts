import { describe, expect, it } from "vitest";

import { getCatalogSearchViewModel } from "./catalog-search.server";

describe("nx-playground eventSource catalog shortcut", () => {
  it("returns provenance view model instead of hybrid search", () => {
    const model = getCatalogSearchViewModel("", {
      packId: "metalcraft-studio",
      plinthSource: "nx-playground",
      eventSource: "nact-tokyo",
    });
    expect(model.nxPlaygroundEventSource?.status).toBe("resolved");
    expect(model.results).toHaveLength(0);
    expect(model.pagination.total).toBe(0);
  });
});
