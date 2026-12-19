import {
  internalRagStepPayloadSchema,
  stableChatFinalSchema,
  stableChatMetaSchema,
} from "@ai-search-portal/contracts";

import {
  createChatRequestId,
  logChatRequestComplete,
  readChatInjectDelayMs,
  readChatInjectRetrievalDelayMs,
  sleepMs,
} from "./chat-observability.js";
import {
  agentModeLabel,
  readAgentLlmMode,
  shouldUseLiveLlm,
} from "./llm/mode.js";
import { tryOptionalLlmCompose } from "./llm/optional-openai.js";
import {
  buildLuiResponse,
  type LuiResponse,
  splitToTokens,
} from "./lui-mock.js";
import { beginChatTrace } from "./observability/langfuse.js";
import {
  type RagPipelineRetrieveOptions,
  runLocalRag,
  runRagPipelineEvents,
} from "./rag/pipeline.js";
import type { SseEventPart } from "./sse-types.js";
import {
  executeItemsLookup,
  executeMetadataLookup,
  isItemsLookupEnabled,
  isMetadataLookupEnabled,
} from "./tools/execute.js";
import { assertQueryableText, GuardrailViolation } from "./tools/guardrails.js";
import { isAllowedTool } from "./tools/registry.js";

export type { SseEventPart } from "./sse-types.js";

export type ChatFixtureCatalogContext = {
  pack?: string;
  task?: string;
  query?: string;
  catalogPrimaryVerdict?: string | null;
};

export type ChatFixtureEnricherResult = {
  response: LuiResponse;
  catalogContext?: ChatFixtureCatalogContext;
};

export type ChatFixtureEnricher = (
  fixture: LuiResponse,
  ctx: { query: string; packId?: string }
) => LuiResponse | ChatFixtureEnricherResult;

function normalizeFixtureEnrichment(
  fixture: LuiResponse,
  enriched: LuiResponse | ChatFixtureEnricherResult
): ChatFixtureEnricherResult {
  if (
    typeof enriched === "object" &&
    enriched !== null &&
    "response" in enriched
  ) {
    return enriched;
  }
  return { response: enriched as LuiResponse };
}

function toolStatusPart(tool: string, status: string): SseEventPart | null {
  if (!isAllowedTool(tool)) {
    return null;
  }
  return {
    event: "internal.tool_status",
    data: JSON.stringify({ tool, status }),
  };
}

async function* emitItemsLookupEvents(
  query: string,
  requestId?: string
): AsyncGenerator<SseEventPart> {
  const started = toolStatusPart("items.lookup", "started");
  if (started) {
    yield started;
  }
  const result = await executeItemsLookup(query, { requestId });
  const done = toolStatusPart(
    "items.lookup",
    result.ok ? "completed" : "failed"
  );
  if (done) {
    yield done;
  }
}

async function* emitMetadataLookupEvents(
  query: string,
  requestId?: string
): AsyncGenerator<SseEventPart> {
  const started = toolStatusPart("metadata.lookup", "started");
  if (started) {
    yield started;
  }
  const result = await executeMetadataLookup(query, { requestId });
  const done = toolStatusPart(
    "metadata.lookup",
    result.ok ? "completed" : "failed"
  );
  if (done) {
    yield done;
  }
}

/**
 * 產生 **內部** SSE 事件流（Gateway 再以 mapInternalSseToStable 轉成對外穩定事件）。
 */
export async function* streamChatInternalEvents(args: {
  query: string;
  traceId?: string;
  requestId?: string;
  /** Override env AGENT_CHAT_INJECT_DELAY_MS (tests). */
  injectDelayMs?: number;
  /** Override env AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS (tests). */
  injectRetrievalDelayMs?: number;
  /** Active context pack for pack-aware local RAG */
  packId?: string;
  /** UI locale for offline golden fixtures. */
  locale?: "en" | "zh-TW";
  /** Phase 3：是否發出 rag.search tool_status */
  emitMockToolStatus?: boolean;
  /** Phase 3：是否跑 RAG internal 步驟事件 */
  includeRagSteps?: boolean;
  /** Phase 3：是否執行 items.lookup（預設：env 啟用時 true） */
  executeItemsLookup?: boolean;
  /** Metadata catalog lookup */
  executeMetadataLookup?: boolean;
  /** Optional pre-bundled corpus (e.g. Cloudflare Workers). */
  retrieveOptions?: RagPipelineRetrieveOptions;
  /** App-layer hook (catalog verdict alignment) — optional. */
  enrichFixture?: ChatFixtureEnricher;
}): AsyncGenerator<SseEventPart> {
  const {
    query,
    traceId,
    packId,
    retrieveOptions,
    emitMockToolStatus = true,
    includeRagSteps = true,
    executeItemsLookup: runItemsLookup = isItemsLookupEnabled(),
    executeMetadataLookup: runMetadataLookup = isMetadataLookupEnabled(),
  } = args;
  const requestId = args.requestId ?? createChatRequestId();
  const injectDelayMs = args.injectDelayMs ?? readChatInjectDelayMs();
  const injectRetrievalDelayMs =
    args.injectRetrievalDelayMs ?? readChatInjectRetrievalDelayMs();
  const streamStarted = performance.now();

  const traceSession = beginChatTrace({ traceId, query });

  try {
    assertQueryableText(query);
  } catch (e) {
    if (e instanceof GuardrailViolation) {
      traceSession?.fail({ code: e.code, message: e.message });
      yield {
        event: "internal.error",
        data: JSON.stringify({ code: e.code, message: e.message }),
      };
      yield { event: "internal.done", data: "{}" };
      return;
    }
    throw e;
  }

  const retrievalStarted = performance.now();
  if (injectRetrievalDelayMs > 0) {
    await sleepMs(injectRetrievalDelayMs);
  }
  const rag = runLocalRag(query, { packId, ...retrieveOptions });
  const fixture = buildLuiResponse(query, {
    ragHits: rag.hits,
    packId: rag.packId ?? packId,
    locale: args.locale,
  });
  const retrievalMs = Math.round(performance.now() - retrievalStarted);

  const modelStarted = performance.now();
  const llmMode = readAgentLlmMode();
  const llm = shouldUseLiveLlm(llmMode)
    ? await tryOptionalLlmCompose({
        query,
        hits: rag.hits,
        fixture,
      })
    : null;
  const baseResponse = llm?.response ?? fixture;
  const enriched = args.enrichFixture
    ? normalizeFixtureEnrichment(
        baseResponse,
        args.enrichFixture(baseResponse, { query, packId })
      )
    : { response: baseResponse };
  const response = enriched.response;
  const agentMode = llm ? agentModeLabel(llmMode) : "offline_fixture";
  if (injectDelayMs > 0) {
    await sleepMs(injectDelayMs);
  }
  const modelMs = Math.round(performance.now() - modelStarted);

  const postStarted = performance.now();
  const outcome = response.outcome ?? "answered";
  const metaPayload = stableChatMetaSchema.parse({
    query,
    summary: response.summary,
    confidence: response.confidence,
    traceId,
    requestId,
    outcome,
    catalogContext: enriched.catalogContext,
    stageTimingsMs: {
      retrieval: retrievalMs,
      model: modelMs,
      postProcessing: 0,
    },
    agentMode,
  });

  yield {
    event: "internal.meta",
    data: JSON.stringify(metaPayload),
  };

  if (runItemsLookup) {
    yield* emitItemsLookupEvents(query, requestId);
  }

  if (runMetadataLookup) {
    yield* emitMetadataLookupEvents(query, requestId);
  }

  if (emitMockToolStatus) {
    const ragStarted = toolStatusPart("rag.search", "started");
    if (ragStarted) {
      yield ragStarted;
    }
  }

  if (includeRagSteps) {
    for await (const ev of runRagPipelineEvents(query, {
      packId,
      ...retrieveOptions,
    })) {
      if (traceSession && ev.event === "internal.rag_step") {
        const parsed = internalRagStepPayloadSchema.safeParse(
          JSON.parse(ev.data)
        );
        if (parsed.success) {
          traceSession.recordRagStep(parsed.data);
        }
      }
      yield ev;
    }
  }

  if (emitMockToolStatus) {
    const ragDone = toolStatusPart("rag.search", "completed");
    if (ragDone) {
      yield ragDone;
    }
  }

  const tokens = splitToTokens(response.answer);
  for (const text of tokens) {
    yield { event: "internal.chunk", data: JSON.stringify({ text }) };
  }

  const postProcessingMs = Math.round(performance.now() - postStarted);
  const stageTimingsMs = {
    retrieval: retrievalMs,
    model: modelMs,
    postProcessing: postProcessingMs,
  };
  const finalPayload = stableChatFinalSchema.parse({
    sources: response.sources,
    nextSteps: response.nextSteps,
    requestId,
    stageTimingsMs,
    ...(response.nextActions?.length
      ? { nextActions: response.nextActions }
      : {}),
  });
  yield { event: "internal.final", data: JSON.stringify(finalPayload) };
  metaPayload.stageTimingsMs = stageTimingsMs;
  traceSession?.complete({
    summary: response.summary,
    confidence: response.confidence,
    sourceCount: response.sources.length,
    answerPreview: response.answer.slice(0, 200),
    requestId,
    stageTimingsMs: metaPayload.stageTimingsMs,
    outcome,
  });
  logChatRequestComplete({
    requestId,
    traceId,
    outcome,
    stageTimingsMs,
    totalMs: Math.round(performance.now() - streamStarted),
  });
  yield { event: "internal.done", data: "{}" };
}
