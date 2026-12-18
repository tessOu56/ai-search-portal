import { describe, expect, it } from "vitest";

import en from "~/shared/i18n/translations/en.json";
import zhTW from "~/shared/i18n/translations/zh-TW.json";

describe("anonymous query scope copy (Option A)", () => {
  it("matches Tess-approved zh-TW and en strings", () => {
    expect(zhTW["queryScope.desc.anonymous"]).toBe(
      "匿名可瀏覽部分資產摘要，受限詳情與進階操作（如活動管理／權限申請）需登入"
    );
    expect(en["queryScope.desc.anonymous"]).toBe(
      "Anonymous visitors can browse selected asset summaries; sign in to view restricted details or run permissioned actions."
    );
  });
});
