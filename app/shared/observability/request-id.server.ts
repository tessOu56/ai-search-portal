/**
 * HTTP request correlation for Remix API routes (BFF).
 */

import {
  buildStructuredApiError,
  CHAT_REQUEST_ID_HEADER,
  resolveChatRequestId,
  type StructuredApiError,
} from "@ai-search-portal/contracts";

export { CHAT_REQUEST_ID_HEADER };

export function resolveHttpRequestId(request: Request): string {
  return resolveChatRequestId({
    header: request.headers.get(CHAT_REQUEST_ID_HEADER),
  });
}

export function requestIdResponseHeaders(requestId: string): HeadersInit {
  return {
    [CHAT_REQUEST_ID_HEADER]: requestId,
    "Cache-Control": "no-store",
  };
}

export function mergeRequestIdHeaders(
  requestId: string,
  init?: ResponseInit
): ResponseInit {
  const headers = new Headers(init?.headers);
  headers.set(CHAT_REQUEST_ID_HEADER, requestId);
  if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", "no-store");
  }
  return { ...init, headers };
}

export function jsonApiResponse(
  request: Request,
  body: unknown,
  init?: ResponseInit
): Response {
  const requestId = resolveHttpRequestId(request);
  return Response.json(body, mergeRequestIdHeaders(requestId, init));
}

export function jsonStructuredErrorResponse(
  request: Request,
  args: {
    error: string;
    code: string;
    status: number;
    extra?: Record<string, unknown>;
  }
): Response {
  const requestId = resolveHttpRequestId(request);
  const payload = buildStructuredApiError({
    error: args.error,
    code: args.code,
    requestId,
  });
  return Response.json(
    args.extra ? { ...payload, ...args.extra } : payload,
    mergeRequestIdHeaders(requestId, { status: args.status })
  );
}

export function logApiCorrelation(event: {
  type: string;
  requestId: string;
  route?: string;
  outcome?: string;
}): void {
  console.warn(
    JSON.stringify({
      type: event.type,
      requestId: event.requestId,
      ...(event.route ? { route: event.route } : {}),
      ...(event.outcome ? { outcome: event.outcome } : {}),
    })
  );
}

export function isStructuredApiError(
  value: unknown
): value is StructuredApiError {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    "code" in value &&
    "requestId" in value &&
    "timestamp" in value
  );
}
