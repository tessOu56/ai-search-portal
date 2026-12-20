import type { LuiResponse } from "@ai-search-portal/agent-core";

import {
  type CatalogPrimaryVerdict,
  type CatalogPrimaryVerdictKind,
  resolveCatalogPrimaryVerdict,
} from "~/features/catalogsearch/catalog-primary-verdict";
import {
  getCatalogSearchViewModel,
  withEnterpriseCatalogState,
} from "~/features/catalogsearch/catalog-search.server";
import type { Locale } from "~/shared/i18n";
import { buildCatalogSearchUrl } from "~/shared/navigation";

export type ChatCatalogContext = {
  packId: string;
  task?: string;
  scopeClassifications: readonly (
    "public" | "internal" | "PII" | "confidential"
  )[];
  locale: Locale;
};

export type ChatCatalogEnrichment = {
  catalogPrimaryVerdict: CatalogPrimaryVerdictKind | null;
  packId: string;
  task?: string;
  query: string;
};

/**
 * Align catalog verdict keywords with offline LUI fixture routing for enterprise
 * golden paths (long natural-language questions that share catalog intent with
 * short keyword searches).
 */
export function resolveCatalogVerdictQuery(
  query: string,
  packId: string
): string {
  const q = query.trim();
  if (!q) return q;
  const isEnterprise =
    packId === "enterprise-mau" || packId.startsWith("enterprise");
  if (!isEnterprise) return q;

  if (/\borders\b|訂單/.test(q)) return "orders";
  if (/customer_profile|\bpii\b|個資|personally identifiable/i.test(q)) {
    return "customer_profile";
  }
  if (/lineage|upstream|血緣|上游/.test(q)) return "lineage";
  return q;
}

function verdictKind(
  verdict: CatalogPrimaryVerdict | null
): CatalogPrimaryVerdictKind | null {
  return verdict?.kind ?? null;
}

function knowledgeSourcesFromModel(
  model: ReturnType<typeof getCatalogSearchViewModel>,
  packId: string
): LuiResponse["sources"] {
  const rows = [
    ...(model.knowledgeResults ?? []),
    ...(model.relatedSuggestions ?? []),
  ];
  return rows.slice(0, 5).map((row) => ({
    title: row.name,
    url:
      row.detailHref ?? buildCatalogSearchUrl({ q: model.query, pack: packId }),
    source: row.source,
  }));
}

function relatedDocsOnlyResponse(
  query: string,
  ctx: ChatCatalogContext,
  verdict: Extract<CatalogPrimaryVerdict, { kind: "related_docs_only" }>,
  sources: LuiResponse["sources"]
): LuiResponse {
  const isZh = ctx.locale === "zh-TW";
  const headline = isZh
    ? "只有相關文件"
    : "Related documentation only — no accessible data asset matched";
  const body = isZh
    ? `「${query}」沒有直接可存取的資料資產；下方僅列出 ${verdict.documentCount} 筆相關說明，不含即時數字或假造的資產命中。`
    : `No governed data asset matched “${query}”. ${verdict.documentCount} related document(s) are cited below — not fabricated figures or asset access.`;

  const catalogHref = buildCatalogSearchUrl({
    q: query,
    pack: ctx.packId,
    task: ctx.task,
    intent: "manual",
  });

  return {
    summary: headline,
    answer: body,
    confidence: 0.82,
    outcome: "related_docs_only",
    sources,
    nextSteps: [
      isZh
        ? "在目錄搜尋中交叉驗證相同關鍵字"
        : "Cross-check the same keywords in catalog search",
      isZh
        ? "若需要資料資產，請走 access-request 示範路徑"
        : "Request governed asset access if you need structured data",
    ],
    nextActions: [
      {
        label: isZh ? "在目錄搜尋繼續" : "Continue in catalog search",
        href: catalogHref,
      },
    ],
  };
}

export function resolveChatCatalogPrimaryVerdict(
  query: string,
  ctx: Omit<ChatCatalogContext, "locale"> & { locale?: Locale }
): {
  verdict: CatalogPrimaryVerdict | null;
  model: ReturnType<typeof getCatalogSearchViewModel>;
} {
  const trimmed = resolveCatalogVerdictQuery(query.trim(), ctx.packId);
  const model = withEnterpriseCatalogState(
    getCatalogSearchViewModel(trimmed, {
      packId: ctx.packId,
      journeyTask: ctx.task,
      intent: "manual",
      locale: ctx.locale,
    }),
    {
      packId: ctx.packId,
      scopeClassifications: ctx.scopeClassifications,
    }
  );
  return {
    verdict: resolveCatalogPrimaryVerdict(model, model.enterpriseCatalogState),
    model,
  };
}

/**
 * Align offline LUI fixtures with the same four-state catalog verdict model.
 */
export function enrichLuiResponseWithCatalogVerdict(
  fixture: LuiResponse,
  query: string,
  ctx: ChatCatalogContext
): { response: LuiResponse; enrichment: ChatCatalogEnrichment } {
  const { verdict, model } = resolveChatCatalogPrimaryVerdict(query, ctx);
  const enrichment: ChatCatalogEnrichment = {
    catalogPrimaryVerdict: verdictKind(verdict),
    packId: ctx.packId,
    task: ctx.task,
    query: query.trim(),
  };

  if (!verdict || verdict.kind === "accessible") {
    return { response: fixture, enrichment };
  }

  if (verdict.kind === "related_docs_only") {
    const sources = knowledgeSourcesFromModel(model, ctx.packId);
    return {
      response: relatedDocsOnlyResponse(query, ctx, verdict, sources),
      enrichment,
    };
  }

  if (verdict.kind === "empty") {
    if (fixture.outcome === "no_result") {
      return { response: fixture, enrichment };
    }
    const isZh = ctx.locale === "zh-TW";
    return {
      response: {
        ...fixture,
        outcome: "no_result",
        summary: isZh
          ? `「${query}」在目錄範圍內查無符合資產。`
          : `No catalog assets matched “${query}”.`,
        answer: isZh
          ? "此為誠實的「真查無」結果，並非只有相關文件。請用下方按鈕在目錄或 metadata 交叉驗證。"
          : "This is an honest empty catalog result — not a related-docs-only outcome. Use the buttons below to cross-check catalog and metadata.",
        nextActions: [
          {
            label: isZh ? "在目錄搜尋" : "Search catalog",
            href: buildCatalogSearchUrl({
              q: query,
              pack: ctx.packId,
              task: ctx.task,
              intent: "manual",
            }),
          },
        ],
      },
      enrichment,
    };
  }

  return { response: fixture, enrichment };
}
