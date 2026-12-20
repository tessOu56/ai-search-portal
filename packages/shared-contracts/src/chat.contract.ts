/**
 * Chat API（LUI）契約：穩定對外 SSE + Agent 內部事件映射。
 * 見 docs/architecture/ai-product/stable-chat-contract.md、specs/events/chat-stream.md
 */

import { z } from "zod";

/** GET /api/chat、GET /v1/chat/stream 共用 query */
export const chatQueryParamsSchema = z.object({
  q: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().min(1).max(2000)),
  sessionId: z.string().min(1).optional(),
  /** Correlates SSE + logs when the browser cannot send X-Request-Id (EventSource). */
  requestId: z.string().uuid().optional(),
  /** UI locale of the page that asked. Omitted keeps request locale resolution. */
  locale: z.enum(["zh-TW", "en"]).optional(),
});

export type ChatQueryParams = z.infer<typeof chatQueryParamsSchema>;

export const chatAgentModeSchema = z.enum(["live_llm", "offline_fixture"]);
export type ChatAgentMode = z.infer<typeof chatAgentModeSchema>;

export const chatStreamOutcomeSchema = z.enum([
  "answered",
  "no_result",
  "timeout",
  "related_docs_only",
]);
export type ChatStreamOutcome = z.infer<typeof chatStreamOutcomeSchema>;

export const catalogPrimaryVerdictKindSchema = z.enum([
  "accessible",
  "restricted_found",
  "related_docs_only",
  "empty",
]);

export const stableChatCatalogContextSchema = z.object({
  pack: z.string().min(1).optional(),
  task: z.string().min(1).optional(),
  query: z.string().optional(),
  catalogPrimaryVerdict: catalogPrimaryVerdictKindSchema.nullable().optional(),
});

export const chatStageTimingsMsSchema = z.object({
  retrieval: z.number().int().nonnegative(),
  model: z.number().int().nonnegative(),
  postProcessing: z.number().int().nonnegative(),
});
export type ChatStageTimingsMs = z.infer<typeof chatStageTimingsMsSchema>;

/** 穩定層：meta */
export const stableChatMetaSchema = z.object({
  query: z.string(),
  summary: z.string(),
  confidence: z.number(),
  traceId: z.string().optional(),
  /** Correlates one chat request across UI, SSE, and server logs. */
  requestId: z.string().uuid().optional(),
  outcome: chatStreamOutcomeSchema.optional(),
  catalogContext: stableChatCatalogContextSchema.optional(),
  stageTimingsMs: chatStageTimingsMsSchema.optional(),
  /** Honest UI badge — Live LLM vs Offline fixture (not auth). */
  agentMode: chatAgentModeSchema.optional(),
});

/** 穩定層：final */
export const luiSourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  /** Origin citation for grounded hits, e.g. glossary terms (T-2026-071). */
  source: z.string().optional(),
});

export const luiNextActionSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});

export type LuiNextAction = z.infer<typeof luiNextActionSchema>;

export const stableChatFinalSchema = z.object({
  sources: z.array(luiSourceSchema),
  nextSteps: z.array(z.string()),
  /** Clickable know→act links. Optional so older fixtures still parse. */
  nextActions: z.array(luiNextActionSchema).optional(),
  requestId: z.string().uuid().optional(),
  stageTimingsMs: chatStageTimingsMsSchema.optional(),
});

/** 穩定層：error 事件 */
export const stableChatErrorSchema = z.object({
  message: z.string(),
  code: z.string().optional(),
});

/** 穩定層：tool_status（Phase 3+） */
export const stableToolStatusSchema = z.object({
  tool: z.string(),
  status: z.string(),
});

/** 內部：chunk */
export const internalChunkPayloadSchema = z.object({
  text: z.string(),
});

/** 內部：tool_status */
export const internalToolStatusPayloadSchema = stableToolStatusSchema;

/** 內部：rag 步驟（不轉發前端） */
export const internalRagStepPayloadSchema = z.object({
  step: z.enum(["retrieve", "rerank", "compose"]),
  detail: z.string().optional(),
});

export type InternalRagStepPayload = z.infer<
  typeof internalRagStepPayloadSchema
>;

/**
 * 將 Agent 內部 SSE 事件映射為對前端穩定事件。
 * `internal.rag_step` 預設略過（不轉發）。
 */
export function mapInternalSseToStable(args: {
  eventName: string;
  data: string;
}):
  | { kind: "mapped"; stableEvent: string; stableData: string }
  | { kind: "skip" }
  | { kind: "skip_internal_only" } {
  const { eventName, data } = args;

  switch (eventName) {
    case "internal.meta": {
      const parsed = JSON.parse(data) as unknown;
      const meta = stableChatMetaSchema.parse(parsed);
      return {
        kind: "mapped",
        stableEvent: "meta",
        stableData: JSON.stringify(meta),
      };
    }
    case "internal.chunk": {
      const parsed = JSON.parse(data) as unknown;
      const chunk = internalChunkPayloadSchema.parse(parsed);
      return { kind: "mapped", stableEvent: "token", stableData: chunk.text };
    }
    case "internal.tool_status": {
      const parsed = JSON.parse(data) as unknown;
      const ts = internalToolStatusPayloadSchema.parse(parsed);
      return {
        kind: "mapped",
        stableEvent: "tool_status",
        stableData: JSON.stringify(ts),
      };
    }
    case "internal.final": {
      const parsed = JSON.parse(data) as unknown;
      const fin = stableChatFinalSchema.parse(parsed);
      return {
        kind: "mapped",
        stableEvent: "final",
        stableData: JSON.stringify(fin),
      };
    }
    case "internal.done":
      return { kind: "mapped", stableEvent: "done", stableData: "done" };
    case "internal.error": {
      const parsed = JSON.parse(data) as unknown;
      const err = stableChatErrorSchema.parse(parsed);
      return {
        kind: "mapped",
        /** 使用 `failure` 避免與 EventSource 內建 `error` 混淆 */
        stableEvent: "failure",
        stableData: JSON.stringify(err),
      };
    }
    case "internal.rag_step":
      return { kind: "skip_internal_only" };
    default:
      return { kind: "skip" };
  }
}
