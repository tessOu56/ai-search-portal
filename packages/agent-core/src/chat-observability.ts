import { randomUUID } from "node:crypto";

export type ChatStageTimingsMs = {
  retrieval: number;
  model: number;
  postProcessing: number;
};

export type ChatStreamOutcome = "answered" | "no_result" | "timeout";

export function createChatRequestId(): string {
  return randomUUID();
}

export function readChatInjectDelayMs(): number {
  const raw = process.env.AGENT_CHAT_INJECT_DELAY_MS?.trim();
  if (!raw) return 0;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, 120_000);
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
