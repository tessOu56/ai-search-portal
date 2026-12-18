import {
  CHAT_REQUEST_ID_HEADER,
  structuredApiErrorSchema,
} from "@ai-search-portal/contracts";

export type ParsedApiError = {
  error: string;
  code: string;
  requestId: string;
  timestamp: string;
};

export async function parseApiErrorResponse(
  response: Response
): Promise<ParsedApiError | null> {
  const headerId = response.headers.get(CHAT_REQUEST_ID_HEADER);
  try {
    const json: unknown = await response.clone().json();
    const parsed = structuredApiErrorSchema.safeParse(json);
    if (parsed.success) {
      return parsed.data;
    }
    if (
      typeof json === "object" &&
      json !== null &&
      "error" in json &&
      typeof (json as { error: unknown }).error === "string"
    ) {
      const code =
        "code" in json && typeof (json as { code: unknown }).code === "string"
          ? (json as { code: string }).code
          : "UNKNOWN";
      const requestId =
        headerId ??
        ("requestId" in json &&
        typeof (json as { requestId: unknown }).requestId === "string"
          ? (json as { requestId: string }).requestId
          : undefined);
      if (!requestId) return null;
      return {
        error: (json as { error: string }).error,
        code,
        requestId,
        timestamp: new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}
