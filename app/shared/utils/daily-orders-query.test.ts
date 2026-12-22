import { describe, expect, it } from "vitest";

import { dailyOrdersSearchQuery } from "./daily-orders-query";

describe("dailyOrdersSearchQuery", () => {
  it("uses the English catalog query on the English page", () => {
    expect(dailyOrdersSearchQuery("en")).toBe("daily orders");
  });

  it("keeps the Traditional Chinese catalog query on the Chinese page", () => {
    expect(dailyOrdersSearchQuery("zh-TW")).toBe("每日訂單");
  });
});
