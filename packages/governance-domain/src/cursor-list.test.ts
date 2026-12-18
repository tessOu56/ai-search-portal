import { describe, expect, it } from "vitest";

import {
  decodeGovernanceCursor,
  encodeGovernanceCursor,
  InvalidGovernanceCursorError,
  sliceCursorPage,
  type SortedRow,
} from "./cursor-list.js";

function rows(ids: string[]): SortedRow<{ id: string }>[] {
  return ids.map((id, index) => ({
    row: { id },
    sortKey: String(1000 - index).padStart(8, "0"),
    id,
  }));
}

describe("cursor-list", () => {
  it("encodes and decodes cursor payloads", () => {
    const cursor = encodeGovernanceCursor({
      sortKey: "2026-01-01",
      id: "evt-1",
    });
    expect(decodeGovernanceCursor(cursor)).toEqual({
      sortKey: "2026-01-01",
      id: "evt-1",
    });
  });

  it("paginates without duplicates or skips", () => {
    const sorted = rows(["a", "b", "c", "d", "e"]);
    const page1 = sliceCursorPage(sorted, { limit: 2 });
    expect(page1.page.map((r) => r.id)).toEqual(["a", "b"]);
    expect(page1.hasMore).toBe(true);
    expect(page1.nextCursor).toBeDefined();

    const page2 = sliceCursorPage(sorted, {
      limit: 2,
      cursor: page1.nextCursor,
    });
    expect(page2.page.map((r) => r.id)).toEqual(["c", "d"]);

    const page3 = sliceCursorPage(sorted, {
      limit: 2,
      cursor: page2.nextCursor,
    });
    expect(page3.page.map((r) => r.id)).toEqual(["e"]);
    expect(page3.hasMore).toBe(false);

    const allIds = [...page1.page, ...page2.page, ...page3.page].map(
      (r) => r.id
    );
    expect(allIds).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("rejects invalid cursors", () => {
    expect(() => decodeGovernanceCursor("not-valid!!!")).toThrow(
      InvalidGovernanceCursorError
    );
    const sorted = rows(["only"]);
    expect(() =>
      sliceCursorPage(sorted, {
        limit: 1,
        cursor: encodeGovernanceCursor({ sortKey: "missing", id: "x" }),
      })
    ).toThrow(InvalidGovernanceCursorError);
  });
});
