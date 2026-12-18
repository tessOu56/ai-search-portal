import type { LoaderFunctionArgs } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loader } from "~/routes/api.catalog.search";

function loaderArgs(url: string, headers?: HeadersInit): LoaderFunctionArgs {
  return {
    request: new Request(url, { headers }),
    params: {},
    context: {},
  } as LoaderFunctionArgs;
}

describe("GET /api/catalog/search", () => {
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.UPSTREAM_SEARCH_INJECT_DELAY_MS;
    delete process.env.CATALOG_SEARCH_BFF_DEADLINE_MS;
    process.env.CATALOG_SEARCH_TIMEOUT_FIX = "1";
  });

  it("echoes X-Request-Id and returns degraded outcome when upstream is slow", async () => {
    vi.useFakeTimers();
    process.env.UPSTREAM_SEARCH_INJECT_DELAY_MS = "5000";
    process.env.CATALOG_SEARCH_BFF_DEADLINE_MS = "1000";
    const requestId = "00000000-0000-4000-8000-0000000000aa";
    const responsePromise = loader(
      loaderArgs(
        `http://localhost/api/catalog/search?q=orders&requestId=${requestId}`,
        { "x-request-id": requestId }
      )
    );
    await vi.advanceTimersByTimeAsync(1000);
    const response = await responsePromise;
    expect(response.headers.get("x-request-id")).toBe(requestId);
    const json = (await response.json()) as {
      data: { outcome: string; requestId: string };
    };
    expect(json.data.requestId).toBe(requestId);
    expect(json.data.outcome).toBe("upstream_timeout");
  });

  it("returns 400 when query missing", async () => {
    const response = await loader(
      loaderArgs("http://localhost/api/catalog/search")
    );
    expect(response.status).toBe(400);
  });
});
