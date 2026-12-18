import { performance } from "node:perf_hooks";

import {
  type SearchTimeoutIncidentArtifact,
  searchTimeoutIncidentArtifactSchema,
} from "@ai-search-portal/contracts";

import {
  CASE_STUDY_FIXTURE_REQUEST_ID,
  incidentHarnessDefaults,
  runCatalogSearchBff,
} from "~/middleware/catalog-search-bff.server";

const HARNESS_COMMAND = "pnpm run repro:search-timeout";

export async function runSearchTimeoutIncidentHarness(): Promise<SearchTimeoutIncidentArtifact> {
  const defaults = incidentHarnessDefaults();
  const query = "orders dataset";

  const runRow = async (
    mode: "legacy" | "fixed",
    label: "before_fix" | "after_fix"
  ) => {
    const started = performance.now();
    const body = await runCatalogSearchBff({
      query,
      requestIdHeader: null,
      requestIdQuery: defaults.fixtureRequestId,
      mode,
      bffDeadlineMs: defaults.bffDeadlineMs,
    });
    const observedWaitMs = Math.round(performance.now() - started);
    return {
      mode: label,
      requestId: body.data.requestId,
      outcome: body.data.outcome,
      stageTimingsMs: body.data.stageTimingsMs,
      bffDeadlineMs: defaults.bffDeadlineMs,
      upstreamInjectMs: defaults.upstreamInjectMs,
      upstreamTimeoutMs: defaults.upstreamTimeoutMs,
      observedWaitMs,
    };
  };

  const rows = [
    await runRow("legacy", "before_fix"),
    await runRow("fixed", "after_fix"),
  ];

  return searchTimeoutIncidentArtifactSchema.parse({
    generatedAt: new Date().toISOString(),
    nodeVersion: process.version,
    command: HARNESS_COMMAND,
    fixtureRequestId: CASE_STUDY_FIXTURE_REQUEST_ID,
    rows,
  });
}
