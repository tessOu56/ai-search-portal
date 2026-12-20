import { describe, expect, it } from "vitest";

import { buildLuiResponse } from "./lui-mock.js";
import type { LocalDoc } from "./rag/local-store.js";

const PACK_ID = "metalcraft-studio";
const DAILY_ORDERS_SUMMARY_PATH = "/metadata/agg-daily-orders-summary";

describe("buildLuiResponse source citation (T-2026-071)", () => {
  it("propagates a glossary hit's `source` onto the matching LuiSource", () => {
    const hit: LocalDoc = {
      id: "eco-ssot",
      title: "Single source of truth (SSOT)",
      kind: "glossary",
      text: "每項資訊指定唯一權威來源，其餘皆為衍生或引用。",
      tags: ["glossary", "ecosystem"],
      refs: [],
      source: "platform-command:specs/domain/engineering.yaml#ssot",
    };

    const response = buildLuiResponse("what is SSOT", {
      ragHits: [hit],
      packId: PACK_ID,
    });

    const cited = response.sources.find((s) => s.title === hit.title);
    expect(cited?.source).toBe(
      "platform-command:specs/domain/engineering.yaml#ssot"
    );
  });

  it("leaves `source` undefined for hits without one (no regression for existing packs)", () => {
    const hit: LocalDoc = {
      id: "term-one-off",
      title: "孤品",
      kind: "glossary",
      text: "獨一無二的作品。",
      tags: ["glossary"],
      refs: [],
    };

    const response = buildLuiResponse("什麼是孤品", {
      ragHits: [hit],
      packId: PACK_ID,
    });

    const cited = response.sources.find((s) => s.title === hit.title);
    expect(cited?.source).toBeUndefined();
  });

  it("uses query-aware PII fixture with metadata evidence links when RAG misses", () => {
    const response = buildLuiResponse(
      "Which datasets contain PII and what access do I need?",
      { packId: PACK_ID }
    );
    expect(response.summary).toMatch(/示範|PII|pii/i);
    expect(response.sources.some((s) => s.url.includes("/metadata"))).toBe(
      true
    );
    expect(
      response.sources.some((s) => s.url.includes("tbl-customer-profile"))
    ).toBe(true);
    // Continue CTAs live in UI buttons — not duplicated in sources
    expect(
      response.sources.every(
        (s) =>
          !/continue in catalog|browse metadata/i.test(s.title) &&
          !s.url.includes("/catalog-search")
      )
    ).toBe(true);
    expect(response.sources.every((s) => !s.url.includes("/dishes"))).toBe(
      true
    );
    expect(
      response.nextActions?.some((a) => a.href.includes("tbl-customer-profile"))
    ).toBe(true);
    expect(
      response.nextActions?.some((a) =>
        a.href.includes("purpose=marketing&role=analyst")
      )
    ).toBe(true);
  });

  it("maps talk/event queries to nx event-portal LIVE nextActions", () => {
    const response = buildLuiResponse("哪裡可以報名講座活動？", {
      packId: PACK_ID,
    });
    expect(
      response.nextActions?.some((a) => a.href.includes("nx-event-portal"))
    ).toBe(true);
    expect(
      response.nextActions?.every((a) => !a.href.includes("/api/dishes"))
    ).toBe(true);
  });

  it("maps auction queries to Plinth LIVE nextActions", () => {
    const response = buildLuiResponse("拍賣拍品在哪裡出價？", {
      packId: PACK_ID,
    });
    expect(
      response.nextActions?.some((a) =>
        a.href.includes("metalcraft-storefront-eta.vercel.app")
      )
    ).toBe(true);
  });

  it("keeps the LUI 結論/依據/下一步 frame on a generic API question", () => {
    const response = buildLuiResponse("什麼是 API gateway？", {
      packId: PACK_ID,
    });
    expect(response.summary).toContain("理解你的問題");
    expect(response.summary).toContain("結論");
    expect(response.summary).toContain("依據");
    expect(response.summary).toContain("下一步");
    expect(response.answer).not.toMatch(/orders 相關資產/);
    expect(response.sources.length).toBeGreaterThan(0);
  });

  it("still routes explicit orders questions to the orders fixture", () => {
    const response = buildLuiResponse("orders 訂單狀態", { packId: PACK_ID });
    // Updated fixture returns actual catalog assets, not glossary
    expect(response.answer).toMatch(
      /order-related assets|GET \/api\/orders|orders table|orders_dashboard/
    );
    // Summary is now English because the fixture returns actual catalog results
    expect(response.summary).toMatch(/order-related|APIs|datasets|catalog/i);
    expect(
      response.sources.every((s) => s.url.includes("metalcraft-studio"))
    ).toBe(true);
    expect(response.nextActions?.[0]?.label).toMatch(/View orders API/i);
    expect(response.nextActions?.[1]?.label).toMatch(/See all orders data/i);
    expect(
      response.nextActions?.some(
        (a) =>
          a.href.includes("/catalog-search?q=orders") &&
          a.href.includes("pack=metalcraft-studio")
      )
    ).toBe(true);
  });

  it("answers the daily-orders report question with the public aggregate and live-query boundary", () => {
    const response = buildLuiResponse("我要做每日訂單報表", {
      packId: PACK_ID,
      locale: "zh-TW",
    });
    expect(response.answer).toMatch(/每日訂單摘要/);
    expect(response.answer).toMatch(/Asia\/Taipei/);
    expect(response.answer).toMatch(/T\+1/);
    expect(response.answer).toMatch(/取消/);
    expect(response.answer).toMatch(/合成範例/);
    expect(response.answer).toMatch(/即時訂單筆數/);
    expect(response.answer).not.toMatch(/GET \/api\/v2\/orders/);
    expect(response.sources[0]?.url).toContain(
      DAILY_ORDERS_SUMMARY_PATH
    );
    expect(response.sources[0]?.url).toContain(
      `catQ=${encodeURIComponent("我要做每日訂單報表")}`
    );
    expect(response.nextActions?.[0]?.href).toContain(
      DAILY_ORDERS_SUMMARY_PATH
    );
  });

  it("answers the daily-orders question in Traditional Chinese when locale is zh-TW", () => {
    const response = buildLuiResponse("昨天有幾筆訂單？", {
      packId: PACK_ID,
      locale: "zh-TW",
    });
    expect(response.answer).toMatch(/每日訂單摘要/);
    expect(response.answer).toMatch(/即時筆數/);
    expect(response.answer).toMatch(/逐筆/);
    expect(response.answer).not.toMatch(/does not query live warehouse/i);
    expect(response.answer).not.toMatch(/fact_orders/);
    expect(response.sources[0]?.url).toContain(
      DAILY_ORDERS_SUMMARY_PATH
    );
    expect(response.nextActions?.[0]?.label).toMatch(/每日訂單摘要/);
    expect(response.nextActions?.[0]?.href).toContain(
      DAILY_ORDERS_SUMMARY_PATH
    );
  });

  it("keeps the English daily-orders fixture when locale is omitted", () => {
    const response = buildLuiResponse("how many orders yesterday", {
      packId: PACK_ID,
    });
    expect(response.answer).toMatch(/Daily Orders Summary/);
    expect(response.answer).toMatch(/live total/i);
    expect(response.sources[0]?.url).toContain(
      DAILY_ORDERS_SUMMARY_PATH
    );
  });

  it("answers PII sample with assets and required access in English", () => {
    const response = buildLuiResponse(
      "Which datasets contain PII and what access do I need?",
      { packId: PACK_ID }
    );
    expect(response.summary).not.toMatch(/已理解|示範/);
    expect(response.answer).not.toMatch(/已理解|依合成|示範/);
    expect(response.answer).toMatch(/customer_profile/);
    expect(response.answer).toMatch(/consent_log/);
    expect(response.answer).toMatch(/access|approval/i);
    expect(response.nextActions?.[0]?.href).toMatch(
      /\/metadata\/tbl-customer-profile/
    );
    expect(
      response.sources.every((s) => s.url.includes("metalcraft-studio"))
    ).toBe(true);
  });

  it("answers customer_profile upstream with lineage assets in English", () => {
    const response = buildLuiResponse(
      "What is the upstream lineage of customer_profile?",
      { packId: PACK_ID }
    );
    expect(response.summary).not.toMatch(/已理解|示範/);
    expect(response.answer).not.toMatch(/email|phone|SSOT|DoD/i);
    expect(response.answer).toMatch(/analytics|db-analytics/i);
    expect(response.nextActions?.[0]?.href).toMatch(
      /\/metadata\/tbl-customer-profile/
    );
    expect(
      response.nextActions?.some((a) =>
        a.href.includes("/metadata/db-analytics")
      )
    ).toBe(true);
  });

  it("prefers orders fixture over agri glossary RAG hits", () => {
    const response = buildLuiResponse(
      "Find APIs and datasets related to orders",
      {
        packId: "agri-supply",
        ragHits: [
          {
            id: "g1",
            kind: "glossary",
            title: "Golden dataset",
            text: "zh glossary definition of orders",
            tags: ["glossary", "orders"],
            source: "glossary#orders",
          },
        ],
      }
    );
    expect(response.answer).toMatch(
      /GET \/api\/v2\/orders|fact_orders|operations_control_tower/
    );
    expect(response.answer).not.toMatch(/Golden dataset|zh glossary/);
    expect(response.sources[0]?.url).toContain("metalcraft-studio");
  });

  it("keeps food queries on loader dishes/recipes without fake REST", () => {
    const response = buildLuiResponse("有沒有食譜 API？", { packId: PACK_ID });
    expect(response.answer).toMatch(/loader|沒有 REST|honest|示範殼/i);
    expect(response.nextActions?.some((a) => a.href === "/dishes")).toBe(true);
    expect(response.nextActions?.some((a) => a.href === "/recipes")).toBe(true);
    expect(
      response.nextActions?.some((a) =>
        a.href.includes("vue-motion-sandbox/recipes")
      )
    ).toBe(true);
    expect(
      response.nextActions?.every(
        (a) =>
          !a.href.includes("/api/dishes") && !a.href.includes("/api/recipes")
      )
    ).toBe(true);
  });
});
