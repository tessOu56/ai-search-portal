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
        need_approval: false,
        require_audit: false,
        mask_fields: [],
        reasons: [],
        decision_id: "d1",
      },
      signedIn: false,
      authRole: null,
      simulatedRole: "analyst",
    });
    expect(lines.current).toBe(
      "metadata.asset.permission.current.guestAggregate"
    );
  });
});
