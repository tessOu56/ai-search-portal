import { describe, expect, it } from "vitest";

import { resolveMetadataAccessEligibility } from "./metadata-access-eligibility";

describe("resolveMetadataAccessEligibility", () => {
  it("marks operations+analyst default deny as blocked", () => {
    const result = resolveMetadataAccessEligibility({
      allow: false,
      need_approval: false,
      require_audit: false,
      mask_fields: [],
      reasons: ["policy: default deny"],
      decision_id: "x",
    });
    expect(result.blocked).toBe(true);
    expect(result.canRequest).toBe(false);
  });

  it("allows need_approval flows", () => {
    const result = resolveMetadataAccessEligibility({
      allow: false,
      need_approval: true,
      require_audit: false,
      mask_fields: [],
      reasons: [],
      decision_id: "x",
    });
    expect(result.blocked).toBe(false);
    expect(result.canRequest).toBe(true);
  });
});
