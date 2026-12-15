import { z } from "zod";

function newCorrelationId(): string {
  return globalThis.crypto.randomUUID();
}

export const chatRequestIdSchema = z.string().uuid();

/** Parse a client- or edge-supplied correlation id; ignore malformed values. */
export function parseChatRequestId(
  value: string | null | undefined
): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  const parsed = chatRequestIdSchema.safeParse(trimmed);
  return parsed.success ? parsed.data : undefined;
}

/**
 * Resolve one chat request id for the full path (browser → gateway → agent-core → tools).
 * Prefer `X-Request-Id`, then `requestId` query (EventSource cannot set headers).
 */
export function resolveChatRequestId(sources: {
  header?: string | null;
  query?: string | null;
}): string {
  return (
    parseChatRequestId(sources.header) ??
    parseChatRequestId(sources.query) ??
    newCorrelationId()
  );
}

export const CHAT_REQUEST_ID_HEADER = "x-request-id";
