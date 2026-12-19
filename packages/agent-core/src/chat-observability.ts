import { randomUUID } from "node:crypto";

export type ChatStageTimingsMs = {
  retrieval: number;
  model: number;
  postProcessing: number;
};

export type ChatStreamOutcome =
  "answered" | "no_result" | "timeout" | "related_docs_only";

export function createChatRequestId(): string {
  return randomUUID();
}

function readBoundedInjectEnv(raw: string | undefined): number {
  const trimmed = raw?.trim();
  if (!trimmed) return 0;
  const n = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 120_000);
}

/** Delay after retrieval/model, before first meta (simulates slow downstream compose). */
export function readChatInjectDelayMs(): number {
  return readBoundedInjectEnv(process.env.AGENT_CHAT_INJECT_DELAY_MS);
}

/** Delay inside retrieval stage (simulates slow index / SQL). */
export function readChatInjectRetrievalDelayMs(): number {
  return readBoundedInjectEnv(process.env.AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS);
}

export function logChatRequestComplete(args: {
  requestId: string;
  traceId?: string;
  outcome: ChatStreamOutcome;
  stageTimingsMs: ChatStageTimingsMs;
  totalMs: number;
}): void {
  const { retrieval, model, postProcessing } = args.stageTimingsMs;
  let slowestStage: keyof ChatStageTimingsMs = "retrieval";
  let slowestMs = retrieval;
  if (model > slowestMs) {
    slowestMs = model;
    slowestStage = "model";
  }
  if (postProcessing > slowestMs) {
    slowestStage = "postProcessing";
  }
  console.warn(
    JSON.stringify({
      type: "chat.request.complete",
      requestId: args.requestId,
      traceId: args.traceId,
      outcome: args.outcome,
      stageTimingsMs: args.stageTimingsMs,
      totalMs: args.totalMs,
      slowestStage,
    })
  );
}

export async function sleepMs(ms: number): Promise<void> {
  if (ms <= 0) return;
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function isEnglishDominantQuery(query: string): boolean {
  const cjk = query.match(/[\u4e00-\u9fff]/g)?.length ?? 0;
  const latin = query.match(/[a-zA-Z]/g)?.length ?? 0;
  return latin > 0 && cjk === 0;
}
