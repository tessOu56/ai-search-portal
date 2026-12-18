import { describe, expect, it } from "vitest";

import { D1AccessRequestRepository } from "./d1-repository.js";

type RowMap = Record<string, unknown>;

function createMockD1(rows: AccessRequestRowLike[]): {
  db: Parameters<typeof D1AccessRequestRepository>[0];
} {
  const store = [...rows];
  const db = {
    prepare(query: string) {
      let bound: unknown[] = [];
      const stmt = {
        bind(...values: unknown[]) {
          bound = values;
          return stmt;
        },
        first<T>() {
          if (query.includes("WHERE id = ?")) {
            const id = bound[0];
            const row = store.find((r) => r.id === id);
            return Promise.resolve((row ?? null) as T | null);
          }
          return Promise.resolve(null as T | null);
        },
        all<T>() {
          return Promise.resolve({ results: store as T[] });
        },
        run() {
          return Promise.resolve({ success: true, meta: {} });
        },
      };
      return stmt;
    },
    batch() {
      return Promise.resolve([]);
    },
    exec() {
      return Promise.resolve({ count: 0, duration: 0 });
    },
  };
  return { db: db as Parameters<typeof D1AccessRequestRepository>[0] };
}

type AccessRequestRowLike = RowMap & { id: string };

describe("D1AccessRequestRepository listAsync", () => {
  it("skips rows with corrupt decision_json without failing the list", async () => {
    const valid = {
      id: "req-good",
      asset_id: "tbl-a",
      asset_name: "A",
      purpose: "analytics",
      role: "analyst",
      requester_id: "requester:analyst",
      status: "approved",
      permission_status: "granted",
      owner: "owner",
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      decision_json: JSON.stringify({
        allow: true,
        need_approval: false,
        mask_fields: [],
        require_audit: false,
        decision_id: "d1",
        reasons: [],
      }),
      terms_accepted_json: null,
    };
    const corrupt = {
      ...valid,
      id: "req-bad",
      decision_json: "{not-json",
    };
    const { db } = createMockD1([corrupt, valid]);
    const repo = new D1AccessRequestRepository(db);
    const rows = await repo.listAsync();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe("req-good");
  });
});
