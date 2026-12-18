import type { AuditEventContract } from "@ai-search-portal/contracts";
import { auditEventSchema } from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

import {
  filterAuditEvents,
  paginateAuditEvents,
} from "./governance-cursor-list.server";

const sample: AuditEventContract = auditEventSchema.parse({
  id: "e1",
  at: "2026-01-10T12:00:00.000Z",
  action: "access_request.approve",
  actor: { role: "data_admin", id: "admin-1" },
  resource: { type: "metadata_asset", id: "asset-a" },
  decisionId: "dec-1",
  outcome: "approved",
  requireAudit: true,
  reasons: ["policy ok"],
});

const sample2: AuditEventContract = auditEventSchema.parse({
  ...sample,
  id: "e2",
  at: "2026-01-09T12:00:00.000Z",
  action: "access_request.deny",
  outcome: "denied",
  actor: { role: "analyst", id: "owner-1" },
});

describe("governance-cursor-list.server", () => {
  it("filters audit events by action and status facets", () => {
    const rows = filterAuditEvents([sample, sample2], {
      action: "access_request.approve",
      status: "approved",
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe("e1");
  });

  it("cursor traversal returns contiguous pages without duplicates", () => {
    const events = [sample, sample2];
    const page1 = paginateAuditEvents({
      events,
      facets: {},
      limit: 1,
    });
    expect(page1.data).toHaveLength(1);
    expect(page1.meta.hasMore).toBe(true);
    const page2 = paginateAuditEvents({
      events,
      facets: {},
      limit: 1,
      cursor: page1.meta.nextCursor,
    });
    expect(page2.data[0]?.id).not.toBe(page1.data[0]?.id);
    expect(page2.meta.hasMore).toBe(false);
  });
});
