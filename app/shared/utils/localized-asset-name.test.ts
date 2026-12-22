import { describe, expect, it } from "vitest";

import { localizedAssetName } from "./localized-asset-name";

const aggregate = {
  name: "每日訂單摘要",
  aggregateCatalogProfile: {
    displayNameZh: "每日訂單摘要",
    displayNameEn: "Daily Orders Summary",
  },
};

describe("localizedAssetName", () => {
  it("uses the English display name on the English page", () => {
    expect(localizedAssetName(aggregate, "en")).toBe("Daily Orders Summary");
  });

  it("keeps the Traditional Chinese display name on the Chinese page", () => {
    expect(localizedAssetName(aggregate, "zh-TW")).toBe("每日訂單摘要");
  });

  it("leaves assets without a bilingual profile unchanged", () => {
    expect(localizedAssetName({ name: "fact_orders" }, "en")).toBe(
      "fact_orders"
    );
  });
});
