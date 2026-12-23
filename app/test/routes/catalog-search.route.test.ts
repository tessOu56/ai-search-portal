import type { LoaderFunctionArgs } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loader } from "~/routes/catalog-search._index";
import {
  applyTestAuthEnv,
  bearer,
  TEST_REVIEWER_TOKEN,
} from "~/test/auth-fixtures";

type CatalogLoaderData = {
  model: {
    results: Array<{ id: string; name: string }>;
    enterpriseCatalogState?: { kind: string; asset?: { id: string } } | null;
  };
};

function args(request: Request): LoaderFunctionArgs {
  return { request, params: {}, context: {} } as LoaderFunctionArgs;
}

const QUERY = encodeURIComponent("POST /api/v2/customers/export");
const PACK = "metalcraft-studio";

function catalogUrl(extra = "") {
  return `http://localhost/catalog-search?q=${QUERY}&pack=${PACK}${extra}`;
}

describe("/catalog-search exact restricted export", () => {
  beforeEach(() => {
    applyTestAuthEnv();
  });

  afterEach(() => {
    applyTestAuthEnv();
  });

  it("returns only the restricted export for a logged-out visitor", async () => {
    const result = (await loader(
      args(new Request(catalogUrl()))
    )) as CatalogLoaderData;
    expect(result.model.results).toEqual([]);
    expect(
      result.model.results.some((row) => row.name.startsWith("GET "))
    ).toBe(false);
    expect(result.model.enterpriseCatalogState).toMatchObject({
      kind: "access_restricted",
      asset: { id: "api-customer-export" },
    });
  });

  it("returns only the restricted export when logged out with public scope", async () => {
    const result = (await loader(
      args(new Request(catalogUrl("&scope=public")))
    )) as CatalogLoaderData;
    expect(result.model.results).toEqual([]);
    expect(
      result.model.results.some((row) => row.name.startsWith("GET "))
    ).toBe(false);
    expect(result.model.enterpriseCatalogState).toMatchObject({
      kind: "access_restricted",
      asset: { id: "api-customer-export" },
    });
  });

  it("returns only the restricted export for a signed-in reviewer", async () => {
    const result = (await loader(
      args(
        new Request(catalogUrl(), {
          headers: { Authorization: bearer(TEST_REVIEWER_TOKEN) },
        })
      )
    )) as CatalogLoaderData;
    expect(result.model.results.map((row) => row.id)).toEqual([
      "api-customer-export",
    ]);
    expect(
      result.model.results.some((row) => row.name.startsWith("GET "))
    ).toBe(false);
  });
});
