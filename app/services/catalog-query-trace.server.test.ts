import { afterEach, describe, expect, it } from "vitest";

import { traceCatalogStage } from "./catalog-query-trace.server";

const ORIGINAL = process.env.CATALOG_PREVIEW_TRACE;

afterEach(() => {
  if (ORIGINAL == null) delete process.env.CATALOG_PREVIEW_TRACE;
  else process.env.CATALOG_PREVIEW_TRACE = ORIGINAL;
});

describe("traceCatalogStage", () => {
  it("runs the catalog stage without requiring a trace exporter", () => {
    delete process.env.CATALOG_PREVIEW_TRACE;
    const value = traceCatalogStage(
      "catalog.index",
      { packId: "metalcraft-studio", queryLength: 8 },
      () => "ok"
    );
    expect(value).toBe("ok");
  });
});
