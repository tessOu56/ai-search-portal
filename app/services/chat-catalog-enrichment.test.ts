import { describe, expect, it } from "vitest";

import {
  enrichLuiResponseWithCatalogVerdict,
  resolveChatCatalogPrimaryVerdict,
} from "./chat-catalog-enrichment.server";

describe("AI catalog verdict enrichment", () => {
  it("keeps LUI answered when enterprise orders query has accessible catalog match", () => {
    const fixture = {
      summary: "Orders APIs",
      answer: "See metadata assets",
      confidence: 0.88,
      outcome: "answered" as const,
      sources: [{ title: "GET /api/orders", url: "/metadata/api-orders" }],
      nextSteps: [],
      nextActions: [{ label: "Open api-orders", href: "/metadata/api-orders" }],
    };
    const { verdict } = resolveChatCatalogPrimaryVerdict(
      "Find APIs and datasets related to orders",
      {
        packId: "enterprise-mau",
        scopeClassifications: ["public", "internal", "PII", "confidential"],
      }
    );
    const { response } = enrichLuiResponseWithCatalogVerdict(
      fixture,
      "Find APIs and datasets related to orders",
      {
        packId: "enterprise-mau",
        locale: "en",
        scopeClassifications: ["public", "internal", "PII", "confidential"],
      }
    );
    expect(verdict?.kind).toBe("accessible");
    expect(response.outcome).toBe("answered");
  });

  it("maps fulfillment to related_docs_only without fabricated numbers", () => {
    const { verdict } = resolveChatCatalogPrimaryVerdict(
      "payment fulfillment",
      {
        packId: "metalcraft-studio",
        scopeClassifications: ["public", "internal", "PII", "confidential"],
      }
    );
    expect(verdict?.kind).toBe("related_docs_only");

    const { response } = enrichLuiResponseWithCatalogVerdict(
      {
        summary: "fixture",
        answer: "should not keep fabricated revenue 42",
        confidence: 0.9,
        sources: [],
        nextSteps: [],
      },
      "payment fulfillment",
      {
        packId: "metalcraft-studio",
        task: "daily-orders",
        locale: "zh-TW",
        scopeClassifications: ["public", "internal", "PII", "confidential"],
      }
    );
    expect(response.outcome).toBe("related_docs_only");
    expect(response.summary).toContain("只有相關文件");
    expect(response.answer).not.toMatch(/42|營收/);
    expect(response.nextActions?.[0]?.href).toContain("task=daily-orders");
    expect(response.nextActions?.[0]?.href).toContain("metalcraft-studio");
  });

  it("maps unknown query to empty verdict separate from related docs", () => {
    const { response, enrichment } = enrichLuiResponseWithCatalogVerdict(
      {
        summary: "fixture",
        answer: "x",
        confidence: 0.5,
        sources: [],
        nextSteps: [],
      },
      "lunar_invoice_shadow_742",
      {
        packId: "metalcraft-studio",
        scopeClassifications: ["public", "internal", "PII", "confidential"],
        locale: "en",
      }
    );
    expect(enrichment.catalogPrimaryVerdict).toBe("empty");
    expect(response.outcome).toBe("no_result");
    expect(response.summary).toMatch(/No catalog assets/i);
  });
});
