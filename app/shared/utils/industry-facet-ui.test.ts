import { describe, expect, it } from "vitest";

import {
  hasIndustryFacetOptions,
  packShowsIndustryFacetUi,
} from "./industry-facet-ui";

describe("industry facet UI gates", () => {
  it("shows industry chips only for the metalcraft pack", () => {
    expect(packShowsIndustryFacetUi("metalcraft-studio")).toBe(true);
    expect(packShowsIndustryFacetUi("enterprise-mau")).toBe(false);
    expect(packShowsIndustryFacetUi(undefined)).toBe(false);
  });

  it("hides chips when the knowledge slice has no industry facets", () => {
    expect(
      hasIndustryFacetOptions({
        materials: [],
        standards: [],
        productTypes: [],
        auctionEligible: false,
      })
    ).toBe(false);
    expect(
      hasIndustryFacetOptions({
        materials: [],
        standards: ["925"],
        productTypes: [],
        auctionEligible: false,
      })
    ).toBe(true);
  });
});
