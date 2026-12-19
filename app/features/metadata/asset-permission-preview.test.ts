import { describe, expect, it } from "vitest";

import { resolveAssetPermissionPreviewLines } from "./asset-permission-preview";

describe("resolveAssetPermissionPreviewLines", () => {
  it("guest on aggregate asset surfaces synthetic-only current line", () => {
    const lines = resolveAssetPermissionPreviewLines({
      asset: {
        classification: "public",
        aggregateCatalogProfile: {
          displayNameZh: "每日訂單摘要",
          displayNameEn: "Daily Orders Summary",
          responsibleTeam: "Commerce",
          updateFrequency: "Daily",
          timezone: "Asia/Taipei",
          countingUnit: "Paid orders",
          cancelRefundRules: "Net refunds",
          syntheticSamples: [
            { label: "2026-12-18", paidOrderCount: 1, isSynthetic: true },
          ],
        },
      },
      policyDecision: {
        allow: false,
        need_approval: true,
        require_audit: false,
        mask_fields: [],
        reasons: ["policy: analyst requires approval"],
        decision_id: "d1",
      },
      signedIn: false,
      authRole: null,
      simulatedRole: "analyst",
      purpose: "analytics",
    });
    expect(lines.current).toBe(
      "metadata.asset.permission.current.guestAggregate"
    );
  });

  it("blocked purpose+role uses comboDenied before guest browse copy", () => {
    const lines = resolveAssetPermissionPreviewLines({
      asset: {
        classification: "internal",
      },
      policyDecision: {
        allow: false,
        need_approval: false,
        require_audit: false,
        mask_fields: [],
        reasons: ["policy: default deny"],
        decision_id: "d2",
      },
      signedIn: false,
      authRole: null,
      simulatedRole: "analyst",
      purpose: "operations",
    });
    expect(lines.current).toBe("metadata.asset.permission.current.comboDenied");
  });

  it("signed-in aggregate browse keeps live-count-closed copy", () => {
    const lines = resolveAssetPermissionPreviewLines({
      asset: {
        classification: "public",
        aggregateCatalogProfile: {
          displayNameZh: "每日訂單摘要",
          displayNameEn: "Daily Orders Summary",
          responsibleTeam: "Commerce",
          updateFrequency: "Daily",
          timezone: "Asia/Taipei",
          countingUnit: "Paid orders",
          cancelRefundRules: "Net refunds",
          syntheticSamples: [
            { label: "2026-12-18", paidOrderCount: 1, isSynthetic: true },
          ],
        },
      },
      policyDecision: {
        allow: false,
        need_approval: false,
        require_audit: false,
        mask_fields: [],
        reasons: ["policy: default deny"],
        decision_id: "d3",
      },
      signedIn: true,
      authRole: "requester",
      simulatedRole: "analyst",
      purpose: "analytics",
    });
    expect(lines.current).toBe(
      "metadata.asset.permission.current.guestAggregate"
    );
  });
});
