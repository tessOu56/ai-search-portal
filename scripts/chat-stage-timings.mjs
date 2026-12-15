#!/usr/bin/env node
/**
 * Reproducible stage breakdown for chat observability drills.
 * Usage:
 *   node scripts/chat-stage-timings.mjs
 *   AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS=6000 node scripts/chat-stage-timings.mjs --scenario retrieval
 *   AGENT_CHAT_INJECT_DELAY_MS=8000 node scripts/chat-stage-timings.mjs --scenario external
 */
import { performance } from "node:perf_hooks";

import { streamChatInternalEvents } from "../packages/agent-core/dist/stream.js";

const QUERY = "Find APIs and datasets related to orders";
const scenarios = {
  baseline: { label: "baseline (no inject)" },
  retrieval: {
    label: "slow retrieval (AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS)",
    env: "AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS",
  },
  external: {
    label: "slow downstream (AGENT_CHAT_INJECT_DELAY_MS)",
    env: "AGENT_CHAT_INJECT_DELAY_MS",
  },
};

function argScenario() {
  const idx = process.argv.indexOf("--scenario");
  const name = idx >= 0 ? process.argv[idx + 1] : "baseline";
  if (!name || !(name in scenarios)) {
    console.error(
      `Unknown scenario "${name}". Use: ${Object.keys(scenarios).join(", ")}`
    );
    process.exit(1);
  }
  return name;
}

function slowestStage(stageTimingsMs) {
  const entries = Object.entries(stageTimingsMs);
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0];
}

async function runOnce(scenarioKey) {
  const scenario = scenarios[scenarioKey];
  const started = performance.now();
  let metaAt = null;
  let finalAt = null;
  let stageTimingsMs = null;
  let requestId = null;

  for await (const part of streamChatInternalEvents({
    query: QUERY,
    packId: "enterprise-mau",
    emitMockToolStatus: false,
    includeRagSteps: false,
    executeItemsLookup: false,
    executeMetadataLookup: false,
  })) {
    if (part.event === "internal.meta" && metaAt === null) {
      metaAt = performance.now() - started;
      const json = JSON.parse(part.data);
      requestId = json.requestId;
    }
    if (part.event === "internal.final") {
      finalAt = performance.now() - started;
      const json = JSON.parse(part.data);
      stageTimingsMs = json.stageTimingsMs;
    }
  }

  const [stage, ms] = slowestStage(stageTimingsMs ?? {});
  const injectMs =
    Number.parseInt(process.env[scenario.env ?? ""] ?? "0", 10) || 0;

  return {
    scenario: scenario.label,
    requestId,
    clientMetaMs: Math.round(metaAt ?? 0),
    clientFinalMs: Math.round(finalAt ?? 0),
    stageTimingsMs,
    slowestStage: stage,
    slowestStageMs: ms,
    injectEnv: scenario.env,
    injectMs,
  };
}

const scenarioKey = argScenario();
const result = await runOnce(scenarioKey);
console.log(JSON.stringify(result, null, 2));
const hint =
  result.slowestStage === "retrieval"
    ? "Bottleneck reads like index / retrieval — tune corpus, cache, or SQL."
    : result.slowestStage === "model"
      ? "Bottleneck reads like model / external compose — tune timeout, provider, or prompt."
      : "Bottleneck reads like post-processing / streaming — tune tool fan-out or payload size.";
console.error(`\nDiagnosis: ${hint}\n`);