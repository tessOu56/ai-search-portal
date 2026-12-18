/**
 * React Router BFF middleware chain for catalog search (request id + stage timings).
 */

import { performance } from "node:perf_hooks";

import {
  catalogSearchBffResponseSchema,
  type CatalogSearchTraceHop,
  resolveChatRequestId,
} from "@ai-search-portal/contracts";

import {
  callUpstreamSearchAdapter,
  localFallbackRows,
  readUpstreamSearchInjectDelayMs,
  readUpstreamSearchTimeoutMs,
  type UpstreamSearchAdapterMode,
} from "~/services/upstream-search-adapter.server";

export const CASE_STUDY_FIXTURE_REQUEST_ID =
  "00000000-0000-4000-8000-0000ca5e7001";

export type CatalogSearchBffInput = {
  query: string;
  requestIdHeader: string | null;
  requestIdQuery: string | null;
  mode: UpstreamSearchAdapterMode;
  bffDeadlineMs: number;
};

export function resolveCatalogSearchRequestId(input: {
  header: string | null;
  query: string | null;
}): string {
  return resolveChatRequestId({
    header: input.header,
    query: input.query,
  });
}

export async function runCatalogSearchBff(input: CatalogSearchBffInput) {
  const requestId = resolveCatalogSearchRequestId({
    header: input.requestIdHeader,
    query: input.requestIdQuery,
  });
  const trace: CatalogSearchTraceHop[] = [
    {
      layer: "browser",
      event: "fetch.start",
      atMs: 0,
      detail: "EventSource-free GET with X-Request-Id",
    },
  ];

  const middlewareStarted = performance.now();
  trace.push({
    layer: "bff_middleware",
    event: "bff.enter",
    atMs: 0,
    detail: `mode=${input.mode}`,
  });

  logCatalogSearchCorrelation({
    type: "catalog.search.request",
    requestId,
    mode: input.mode,
    query: input.query,
  });

  const middlewareMs = Math.round(performance.now() - middlewareStarted);

  trace.push({
    layer: "upstream_adapter",
    event: "upstream.call",
    atMs: middlewareMs,
  });

  let upstreamMs = 0;
  let fallbackMs = 0;
  let outcome: "ok" | "degraded" | "upstream_timeout" = "ok";
  let results = localFallbackRows(input.query);

  if (input.mode === "legacy") {
    const upstream = await callUpstreamSearchAdapter({
      query: input.query,
      requestId,
      mode: "legacy",
    });
    upstreamMs = upstream.upstreamMs;
    if (upstream.ok) {
      results = upstream.rows;
      outcome = "ok";
      trace.push({
        layer: "upstream_adapter",
        event: "upstream.ok",
        atMs: middlewareMs + upstreamMs,
      });
    }
  } else {
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), input.bffDeadlineMs);
    const upstream = await callUpstreamSearchAdapter({
      query: input.query,
      requestId,
      mode: "fixed",
      signal: controller.signal,
    });
    clearTimeout(deadline);
    upstreamMs = upstream.upstreamMs;

    if (upstream.ok) {
      results = upstream.rows;
      outcome = "ok";
      trace.push({
        layer: "upstream_adapter",
        event: "upstream.ok",
        atMs: middlewareMs + upstreamMs,
      });
    } else {
      const fallbackStarted = performance.now();
      results = localFallbackRows(input.query);
      fallbackMs = Math.round(performance.now() - fallbackStarted);
      outcome = "upstream_timeout";
      trace.push({
        layer: "upstream_adapter",
        event: "upstream.timeout",
        atMs: middlewareMs + upstreamMs,
        detail: upstream.code,
      });
      trace.push({
        layer: "bff_middleware",
        event: "bff.degraded_response",
        atMs: middlewareMs + upstreamMs + fallbackMs,
      });
    }
  }

  const total = middlewareMs + upstreamMs + fallbackMs;

  const body = catalogSearchBffResponseSchema.parse({
    data: {
      requestId,
      query: input.query,
      outcome,
      results,
      stageTimingsMs: {
        middleware: middlewareMs,
        upstream: upstreamMs,
        fallback: fallbackMs,
        total,
      },
      trace,
    },
  });

  logCatalogSearchCorrelation({
    type: "catalog.search.complete",
    requestId,
    mode: input.mode,
    outcome: body.data.outcome,
    slowestMs: Math.max(middlewareMs, upstreamMs, fallbackMs),
  });

  return body;
}

export function logCatalogSearchCorrelation(event: {
  type: string;
  requestId: string;
  mode?: UpstreamSearchAdapterMode;
  query?: string;
  outcome?: string;
  slowestMs?: number;
}): void {
  console.warn(
    JSON.stringify({
      type: event.type,
      requestId: event.requestId,
      ...(event.mode ? { mode: event.mode } : {}),
      ...(event.query ? { query: event.query } : {}),
      ...(event.outcome ? { outcome: event.outcome } : {}),
      ...(event.slowestMs !== undefined ? { slowestMs: event.slowestMs } : {}),
    })
  );
}

export function readCatalogSearchBffDeadlineMs(): number {
  const raw = process.env.CATALOG_SEARCH_BFF_DEADLINE_MS?.trim();
  const parsed = raw ? Number.parseInt(raw, 10) : 3000;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3000;
}

export function isCatalogSearchFixEnabled(): boolean {
  return process.env.CATALOG_SEARCH_TIMEOUT_FIX !== "0";
}

export function incidentHarnessDefaults() {
  return {
    bffDeadlineMs: readCatalogSearchBffDeadlineMs(),
    upstreamInjectMs: readUpstreamSearchInjectDelayMs(),
    upstreamTimeoutMs: readUpstreamSearchTimeoutMs(),
    fixtureRequestId: CASE_STUDY_FIXTURE_REQUEST_ID,
  };
}
