import { describe, expect, it } from "vitest";

import { resolvePortalAudienceHighlights } from "./catalog-portal-audience.server";

describe("resolvePortalAudienceHighlights", () => {
  it("loads metalcraft aggregate and public API profiles for internal ops", () => {
    const highlights = resolvePortalAudienceHighlights(
      "metalcraft-studio",
      "internal-ops",
      "每日訂單"
    );
    expect(highlights).not.toBeNull();
    expect(highlights?.aggregateAssetId).toBe("agg-daily-orders-summary");
    expect(highlights?.aggregateProfile?.displayNameEn).toBe(
      "Daily Orders Summary"
    );
    expect(highlights?.aggregateHref).toContain("agg-daily-orders-summary");
  });

  it("exposes partner API profile for external partners", () => {
    const highlights = resolvePortalAudienceHighlights(
      "metalcraft-studio",
      "external-partners"
    );
    expect(highlights?.publicApiProfile?.apiVersion).toBe("v2");
    expect(highlights?.publicApiProfile?.path).toBe("/api/v2/orders/status");
    expect(
      highlights?.publicApiProfile?.syntheticSampleJson.tracking_token
    ).toBe("MC-DEMO-7F3A");
  });

  it("returns null for other packs", () => {
    expect(
      resolvePortalAudienceHighlights("enterprise-mau", "internal-ops")
    ).toBeNull();
  });
});
