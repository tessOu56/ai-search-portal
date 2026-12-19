import { describe, expect, it } from "vitest";

import {
  CATALOG_JOURNEY_TASK,
  resolveJourneyPortalAudience,
} from "./catalog-journey";

describe("resolveJourneyPortalAudience", () => {
  it("defaults orders-integrate to external partners when audience omitted", () => {
    expect(
      resolveJourneyPortalAudience(CATALOG_JOURNEY_TASK.ordersIntegrate, null)
    ).toBe("external-partners");
  });

  it("respects explicit internal-ops on integrate journey", () => {
    expect(
      resolveJourneyPortalAudience(
        CATALOG_JOURNEY_TASK.ordersIntegrate,
        "internal-ops"
      )
    ).toBe("internal-ops");
  });

  it("keeps internal-ops default for daily-orders task", () => {
    expect(
      resolveJourneyPortalAudience(CATALOG_JOURNEY_TASK.dailyOrders, null)
    ).toBe("internal-ops");
  });
});
