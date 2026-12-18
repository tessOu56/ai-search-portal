/**
 * Upstream catalog search adapter (simulated HTTP dependency for offline dev).
 */

import { performance } from "node:perf_hooks";

import type { CatalogSearchBffRow } from "@ai-search-portal/contracts";

export type UpstreamSearchAdapterMode = "legacy" | "fixed";

export type UpstreamSearchAdapterResult =
  | {
      ok: true;
      rows: CatalogSearchBffRow[];
      upstreamMs: number;
    }
  | {
      ok: false;
      code: "UPSTREAM_TIMEOUT" | "UPSTREAM_ABORTED";
      upstreamMs: number;
    };

function readInjectDelayMs(): number {
  const raw = process.env.UPSTREAM_SEARCH_INJECT_DELAY_MS?.trim();
  const parsed = raw ? Number.parseInt(raw, 10) : 8000;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 8000;
}

function readUpstreamTimeoutMs(): number {
  const raw = process.env.UPSTREAM_SEARCH_TIMEOUT_MS?.trim();
  const parsed = raw ? Number.parseInt(raw, 10) : 2500;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 2500;
}

function delayMs(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function syntheticRows(query: string): CatalogSearchBffRow[] {
  const q = query.trim() || "catalog";
  return [
    {
      id: "upstream-dataset-orders",
      title: `Upstream index hit: orders (${q})`,
      source: "upstream",
    },
  ];
}

export function readUpstreamSearchTimeoutMs(): number {
  return readUpstreamTimeoutMs();
}

export function readUpstreamSearchInjectDelayMs(): number {
  return readInjectDelayMs();
}

/**
 * Simulates a slow upstream search microservice.
 * Legacy mode ignores abort signals (pre-fix leak). Fixed mode honors AbortSignal.
 */
export async function callUpstreamSearchAdapter(input: {
  query: string;
  requestId: string;
  mode: UpstreamSearchAdapterMode;
  signal?: AbortSignal;
}): Promise<UpstreamSearchAdapterResult> {
  const injectMs = readInjectDelayMs();
  const started = performance.now();

  try {
    if (input.mode === "legacy") {
      await delayMs(injectMs);
    } else {
      await delayMs(injectMs, input.signal);
    }
  } catch {
    const upstreamMs = Math.round(performance.now() - started);
    return {
      ok: false,
      code: "UPSTREAM_ABORTED",
      upstreamMs,
    };
  }

  const upstreamMs = Math.round(performance.now() - started);
  if (input.mode === "fixed" && input.signal?.aborted) {
    return {
      ok: false,
      code: "UPSTREAM_ABORTED",
      upstreamMs,
    };
  }

  return {
    ok: true,
    rows: syntheticRows(input.query),
    upstreamMs,
  };
}

export function localFallbackRows(query: string): CatalogSearchBffRow[] {
  const q = query.trim() || "catalog";
  return [
    {
      id: "local-cache-orders-api",
      title: `Cached catalog row: GET /datasets/orders (${q})`,
      source: "local_fallback",
    },
  ];
}
