import { auditEventSchema } from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

import type { AccessApplicationContract } from "~/shared/contracts";

import {
  accessApplicationsToCsv,
  auditEventsToCsv,
  escapeCsvCell,
  governanceExportFilename,
} from "./governance-export";

const SAMPLE_AUDIT = auditEventSchema.parse({
  id: "aud-1",
  at: "2026-07-09T12:00:00.000Z",
  action: "access_request.approve",
  actor: { role: "analyst", id: "principal:reviewer" },
  resource: { type: "metadata_asset", id: "tbl-customer-profile" },
  decisionId: "dec-1",
  requestId: "req-1",
  outcome: "approved",
  requireAudit: true,
  reasons: ["policy: confidential classification requires audit log"],
});

const SAMPLE_APP: AccessApplicationContract = {
  id: "req-1",
  assetId: "tbl-customer-profile",
  assetName: "customer_profile",
  purpose: "marketing",
  role: "analyst",
  requesterId: "principal:requester",
  status: "pending_approval",
  permissionStatus: "pending",
  owner: "data-owner",
  createdAt: "2026-07-09T12:00:00.000Z",
  updatedAt: "2026-07-09T12:00:00.000Z",
  decision: {
    allow: false,
    need_approval: true,
    mask_fields: ["email"],
    require_audit: true,
    decision_id: "dec-1",
    reasons: ["=cmd|' /C calc'!A0"],
  },
};

describe("governance-export", () => {
  it("prefixes formula-like CSV cells to block injection", () => {
    expect(escapeCsvCell("=1+1")).toBe(`'=1+1`);
    expect(escapeCsvCell("+1234")).toBe(`'+1234`);
    expect(escapeCsvCell("-sum(a1)")).toBe(`'-sum(a1)`);
    expect(escapeCsvCell("@import")).toBe(`'@import`);
  });

  it("quotes commas and newlines in audit CSV rows", () => {
    const event = auditEventSchema.parse({
      ...SAMPLE_AUDIT,
      reasons: ["reason with, comma", "line\ntwo"],
    });
    const csv = auditEventsToCsv([event]);
    expect(csv).toContain("reason with, comma; line\ntwo");
    expect(csv.split("\n").length).toBeGreaterThanOrEqual(3);
  });

  it("serializes audit columns in stable order", () => {
    const csv = auditEventsToCsv([SAMPLE_AUDIT]);
    const [header, row] = csv.trim().split("\n");
    expect(header).toBe(
      "id,at,action,actor_role,actor_id,resource_type,resource_id,decision_id,request_id,outcome,require_audit,reasons"
    );
    expect(row).toContain("access_request.approve");
    expect(row).toContain("tbl-customer-profile");
    expect(row).toContain("true");
  });

  it("escapes malicious asset names in access application export", () => {
    const csv = accessApplicationsToCsv([
      { ...SAMPLE_APP, assetName: "=cmd|' /C calc'!A0" },
    ]);
    expect(csv).toContain("'=cmd|' /C calc'!A0");
  });

  it("builds deterministic download filenames", () => {
    expect(governanceExportFilename("audit", "csv")).toMatch(
      /^audit-trail-\d{4}-\d{2}-\d{2}\.csv$/
    );
    expect(governanceExportFilename("access", "json")).toMatch(
      /^access-trail-\d{4}-\d{2}-\d{2}\.json$/
    );
  });
});
