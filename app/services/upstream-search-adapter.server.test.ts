import { afterEach, describe, expect, it, vi } from "vitest";

import {
  callUpstreamSearchAdapter,
  localFallbackRows,
} from "~/services/upstream-search-adapter.server";

describe("upstream-search-adapter", () => {
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.UPSTREAM_SEARCH_INJECT_DELAY_MS;
  });

  it("legacy mode ignores abort signal until inject completes", async () => {
    vi.useFakeTimers();
    process.env.UPSTREAM_SEARCH_INJECT_DELAY_MS = "5000";
    const controller = new AbortController();
    const promise = callUpstreamSearchAdapter({
      query: "orders",
      requestId: "00000000-0000-4000-8000-000000000001",
      mode: "legacy",
      signal: controller.signal,
    });
    controller.abort();
    await vi.advanceTimersByTimeAsync(5000);
    const result = await promise;
    expect(result.ok).toBe(true);
  });

  it("fixed mode aborts when signal fires before inject completes", async () => {
    vi.useFakeTimers();
    process.env.UPSTREAM_SEARCH_INJECT_DELAY_MS = "5000";
    const controller = new AbortController();
    const promise = callUpstreamSearchAdapter({
      query: "orders",
      requestId: "00000000-0000-4000-8000-000000000002",
      mode: "fixed",
      signal: controller.signal,
    });
    await vi.advanceTimersByTimeAsync(1000);
    controller.abort();
    const result = await promise;
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("UPSTREAM_ABORTED");
  });

  it("local fallback rows stay on-portal", () => {
    const rows = localFallbackRows("orders");
    expect(rows[0]?.source).toBe("local_fallback");
  });
});
