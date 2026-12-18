/**
 * Deterministic opaque cursor pagination (sort key + tie-breaker id).
 */

export type CursorPayload = {
  sortKey: string;
  id: string;
};

export type CursorListSlice<T> = {
  page: T[];
  nextCursor?: string;
  prevCursor?: string;
  hasMore: boolean;
  totalMatched: number;
};

export class InvalidGovernanceCursorError extends Error {
  readonly code = "INVALID_CURSOR" as const;
  constructor(message = "Invalid or expired cursor") {
    super(message);
    this.name = "InvalidGovernanceCursorError";
  }
}

function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const b64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(binary, "binary").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

function base64UrlDecode(cursor: string): string {
  const padded = cursor.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const b64 = padded + "=".repeat(padLen);
  const binary =
    typeof atob === "function"
      ? atob(b64)
      : Buffer.from(b64, "base64").toString("binary");
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeGovernanceCursor(payload: CursorPayload): string {
  return base64UrlEncode(JSON.stringify(payload));
}

export function decodeGovernanceCursor(cursor: string): CursorPayload {
  try {
    const parsed = JSON.parse(base64UrlDecode(cursor)) as {
      sortKey?: unknown;
      id?: unknown;
    };
    if (
      typeof parsed.sortKey !== "string" ||
      parsed.sortKey.length === 0 ||
      typeof parsed.id !== "string" ||
      parsed.id.length === 0
    ) {
      throw new InvalidGovernanceCursorError();
    }
    return { sortKey: parsed.sortKey, id: parsed.id };
  } catch (error) {
    if (error instanceof InvalidGovernanceCursorError) throw error;
    throw new InvalidGovernanceCursorError();
  }
}

export type SortedRow<T> = {
  row: T;
  sortKey: string;
  id: string;
};

function compareSortedRows<T>(a: SortedRow<T>, b: SortedRow<T>): number {
  const keyCmp = b.sortKey.localeCompare(a.sortKey);
  if (keyCmp !== 0) return keyCmp;
  return b.id.localeCompare(a.id);
}

export function sliceCursorPage<T>(
  rows: SortedRow<T>[],
  options: {
    limit: number;
    cursor?: string;
  }
): CursorListSlice<T> {
  const sorted = [...rows].sort(compareSortedRows);
  const totalMatched = sorted.length;
  let startIndex = 0;
  if (options.cursor) {
    const decoded = decodeGovernanceCursor(options.cursor);
    const anchorIndex = sorted.findIndex(
      (entry) => entry.sortKey === decoded.sortKey && entry.id === decoded.id
    );
    if (anchorIndex < 0) {
      throw new InvalidGovernanceCursorError(
        "Cursor no longer valid for query"
      );
    }
    startIndex = anchorIndex + 1;
  }
  const pageSlice = sorted.slice(startIndex, startIndex + options.limit);
  const last = pageSlice.at(-1);
  const hasMore = startIndex + options.limit < totalMatched;
  const nextCursor =
    hasMore && last
      ? encodeGovernanceCursor({ sortKey: last.sortKey, id: last.id })
      : undefined;
  let prevCursor: string | undefined;
  if (startIndex > options.limit) {
    const anchor = sorted[startIndex - options.limit - 1];
    prevCursor = encodeGovernanceCursor({
      sortKey: anchor.sortKey,
      id: anchor.id,
    });
  }
  return {
    page: pageSlice.map((entry) => entry.row),
    nextCursor,
    prevCursor,
    hasMore,
    totalMatched,
  };
}
