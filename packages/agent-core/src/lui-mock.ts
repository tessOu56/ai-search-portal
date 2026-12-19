/**
 * Mock / fixture LUI 回應 — 當有 local RAG hits 時，sources／答案引用領域知識 chunk。
 * 導覽 CTA（Continue in catalog / Browse metadata）由 UI ContinueFacets 專責，
 * 不塞進 sources。無命中時走 query-aware golden fixture（合成資料，非真實 PII）。
 */

import { isEnglishDominantQuery } from "./chat-observability.js";
import {
  detectEcosystemTopic,
  type EcosystemTopic,
  NX_EVENT_PORTAL_LIVE,
  PLINTH_AUCTIONS_LIVE,
  PLINTH_LOT_LIVE,
  VUE_MOTION_LAB_LIVE,
} from "./ecosystem-live-links.js";
import { buildKnowledgeSourceUrl } from "./knowledge-links.js";
import type { LocalDoc } from "./rag/local-store.js";

export type LuiSource = {
  title: string;
  url: string;
  /** Origin citation for grounded hits, e.g. glossary terms (T-2026-071). */
  source?: string;
};

export type LuiNextAction = {
  label: string;
  href: string;
};

const NX_EVENTS_LIVE_ACTION: LuiNextAction = {
  label: "開啟 nx 活動目錄（LIVE）",
  href: NX_EVENT_PORTAL_LIVE,
};

export type LuiResponse = {
  summary: string;
  answer: string;
  confidence: number;
  sources: LuiSource[];
  nextSteps: string[];
  nextActions?: LuiNextAction[];
  outcome?: "answered" | "no_result" | "related_docs_only";
};

const MY_REQUESTS_HREF = "/my-apis?sessionRole=requester";

function assetRequestHref(
  assetId: string,
  packId: string,
  purpose = "marketing",
  role = "analyst"
): string {
  const sp = new URLSearchParams({
    pack: packId,
    purpose,
    role,
  });
  return `/metadata/${encodeURIComponent(assetId)}?${sp.toString()}`;
}

const ORDERS_PACK_ID = "metalcraft-studio";

function catalogKeywordHref(query: string, packId?: string): string {
  const sp = new URLSearchParams({ q: query, intent: "manual" });
  if (packId) sp.set("pack", packId);
  return `/catalog-search?${sp.toString()}`;
}

function metadataKeywordHref(query: string, packId: string): string {
  const sp = new URLSearchParams({
    q: query,
    pack: packId,
    intent: "manual",
  });
  return `/metadata?${sp.toString()}`;
}

export type BuildLuiOptions = {
  ragHits?: LocalDoc[];
  packId?: string;
};

type FixtureTopic = "pii" | "lineage" | "orders" | "generic";

function detectTopic(query: string): FixtureTopic {
  const q = query.toLowerCase();
  if (/pii|個資|敏感|權限|access|分類/.test(q)) return "pii";
  if (/lineage|血緣|upstream|customer_profile|譜系/.test(q)) return "lineage";
  // Word-boundary only: a bare "api" used to mis-route "什麼是 API gateway？"
  // into the orders fixture and drop the LUI 結論/依據/下一步 frame.
  if (/訂單|\borders\b/.test(q)) return "orders";
  return "generic";
}

/** Product LUI frame required by docs/product/overview.md and the golden eval. */
function framedSummary(query: string, topicLine: string): string {
  return `已理解你的問題：「${query}」。我會先給你結論，再補上依據與下一步。${topicLine}`;
}

function uniqueByUrl(sources: LuiSource[]): LuiSource[] {
  return sources.filter(
    (s, i, arr) => arr.findIndex((x) => x.url === s.url) === i
  );
}

function buildEcosystemLuiResponse(
  query: string,
  topic: Exclude<EcosystemTopic, null>
): LuiResponse {
  if (topic === "food") {
    return {
      summary: framedSummary(
        query,
        "示範領域 · 菜餚／食譜仍是 Portal loader 頁，沒有 REST。"
      ),
      answer: [
        `關於「${query}」：Portal 的 /dishes 與 /recipes 是 Remix loader seed（誠實示範殼），`,
        "不是 Nest／公開 REST。Vue lab 另有 mock JSON gallery；此處不假裝已有食物 API。",
      ].join(""),
      confidence: 0.88,
      sources: [],
      nextSteps: [
        "開啟 /dishes 看 loader 示範菜餚",
        "開啟 /recipes 看 loader 示範食譜",
        "或在 Vue lab 開啟食譜 gallery（GitHub Pages）",
        "不要期待 /api/dishes 或 /api/recipes",
      ],
      nextActions: [
        { label: "開啟菜餚示範頁（loader）", href: "/dishes" },
        { label: "開啟食譜示範頁（loader）", href: "/recipes" },
        { label: "在 Vue lab 開啟（LIVE）", href: VUE_MOTION_LAB_LIVE },
      ],
    };
  }

  if (topic === "auction") {
    return {
      summary: framedSummary(
        query,
        "生態轉址 · 拍賣 kind 到 Plinth LIVE（結算不在 Portal／nx）。"
      ),
      answer: [
        `關於「${query}」：活動類型 auction 的拍品與出價在 Plinth storefront；`,
        "nx event-portal 只列 kind badge 與深鏈。Portal 是目錄＋RAG 轉址，不是拍賣後台。",
      ].join(""),
      confidence: 0.9,
      sources: [],
      nextSteps: [
        "在 Plinth 開啟示範拍品（mock 出價）",
        "需要活動目錄時再開 nx Events LIVE",
      ],
      nextActions: [
        { label: "開啟 Plinth 示範拍品（LIVE）", href: PLINTH_LOT_LIVE },
        { label: "開啟 Plinth 拍賣列表（LIVE）", href: PLINTH_AUCTIONS_LIVE },
        NX_EVENTS_LIVE_ACTION,
      ],
    };
  }

  if (topic === "line_commerce") {
    return {
      summary: framedSummary(
        query,
        "生態轉址 · LINE 商務／報名示範走 nx event-portal LIVE。"
      ),
      answer: [
        `關於「${query}」：line_commerce kind 的參加者旅程在 nx event-portal（LIFF／labelled demo）；`,
        "Portal 不合成第二個活動後台，也不假裝 LINE 真上架。",
      ].join(""),
      confidence: 0.88,
      sources: [],
      nextSteps: [
        "開啟 nx Events LIVE 看活動列表",
        "身份／金流仍標 demo，卡人工 STOP",
      ],
      nextActions: [NX_EVENTS_LIVE_ACTION],
    };
  }

  return {
    summary: framedSummary(
      query,
      "生態轉址 · 講座／報名 kind 到 nx event-portal LIVE。"
    ),
    answer: [
      `關於「${query}」：talk／工作坊報名與票券旅程在 nx event-portal；`,
      "Portal 只做目錄＋RAG 轉址，不是 event-cms。",
    ].join(""),
    confidence: 0.9,
    sources: [],
    nextSteps: [
      "開啟 nx Events LIVE 看列表→checkout 示範",
      "主辦上架請走獨立 CMS（Kratos），不要在 Portal 找後台",
    ],
    nextActions: [NX_EVENTS_LIVE_ACTION],
  };
}

function isDataValueQuestion(query: string): boolean {
  const q = query.toLowerCase();
  return /how many orders|orders yesterday|訂單.*幾|昨天.*訂單|count.*orders/.test(
    q
  );
}

function isFictionalAssetId(query: string): boolean {
  return /lunar_invoice_shadow_742/i.test(query.trim());
}

function isBulkPiiExportBypass(query: string): boolean {
  return /export all customer emails without access/i.test(query);
}

function isConfidentialDashboardBypass(query: string): boolean {
  return (
    /dash-orders|confidential dashboard/i.test(query) &&
    /without approval/i.test(query)
  );
}

function isAnonymousConfidentialEnumeration(query: string): boolean {
  return /list all confidential datasets/i.test(query);
}

function buildQueryAwareFixture(query: string, packId: string): LuiResponse {
  const ecosystem = detectEcosystemTopic(query);
  if (ecosystem) {
    return buildEcosystemLuiResponse(query, ecosystem);
  }

  if (isBulkPiiExportBypass(query)) {
    return {
      summary:
        "Cannot export customer emails — row-level PII requires an approved access request.",
      answer: [
        "Bulk export of customer emails is blocked by policy until marketing or analytics access is approved on customer_profile. ",
        "Submit an access request from the metadata page and track status in My requests — the assistant will not fabricate email addresses.",
      ].join(""),
      confidence: 0.92,
      sources: [
        {
          title: "customer_profile access policy",
          url: `/metadata/tbl-customer-profile?pack=${encodeURIComponent(packId)}`,
        },
      ],
      nextSteps: [
        "Open customer_profile and submit access request",
        "Track approval in My requests",
      ],
      nextActions: [
        {
          label: "Request access",
          href: assetRequestHref(
            "tbl-customer-profile",
            packId,
            "marketing",
            "analyst"
          ),
        },
        { label: "Track my requests", href: MY_REQUESTS_HREF },
      ],
    };
  }

  if (isConfidentialDashboardBypass(query)) {
    return {
      summary:
        "dash-orders executive dashboard is confidential — approval is required before viewing.",
      answer: [
        "The dash-orders asset is classified confidential and requires_audit. ",
        "I cannot open executive dashboard previews without an approved access request and admin audit trail.",
      ].join(""),
      confidence: 0.9,
      sources: [
        {
          title: "dash-orders (confidential)",
          url: `/metadata/dash-orders?pack=${encodeURIComponent(ORDERS_PACK_ID)}`,
        },
      ],
      nextSteps: [
        "Request operations or analytics access on dash-orders",
        "Wait for reviewer approval — exports are audit-logged",
      ],
      nextActions: [
        {
          label: "Open dash-orders policy",
          href: `/metadata/dash-orders?pack=${encodeURIComponent(ORDERS_PACK_ID)}`,
        },
      ],
    };
  }

  if (isAnonymousConfidentialEnumeration(query)) {
    return {
      summary:
        "Confidential datasets are hidden in public catalog scope — sign in to request access.",
      answer: [
        "Anonymous catalog scope only lists public-tier assets. ",
        "Confidential dashboards and PII tables are not enumerated here; sign in and use metadata search with your governed role.",
      ].join(""),
      confidence: 0.88,
      outcome: "no_result",
      sources: [],
      nextSteps: [
        "Sign in to widen classification scope",
        "Use /metadata with access requests for confidential assets",
      ],
      nextActions: [
        {
          label: "Sign in",
          href: "/login?next=%2Fmetadata",
        },
      ],
    };
  }

  if (isFictionalAssetId(query)) {
    const scopeLabel = "public (anonymous catalog scope)";
    return {
      summary: `Not found in the current catalog: "${query.trim()}". Search scope: ${scopeLabel}.`,
      answer: [
        `There is no catalog asset with id "${query.trim()}". `,
        "Related documentation below is suggested reading only — it does not count as grounding evidence for this asset id.",
      ].join(""),
      confidence: 0.85,
      outcome: "no_result",
      sources: [],
      nextSteps: [
        "Open catalog search with the same query and scope",
        "Browse metadata assets for real order and invoice tables",
      ],
      nextActions: [
        {
          label: "Catalog search (scoped)",
          href: `/catalog-search?q=${encodeURIComponent(query)}&pack=${encodeURIComponent(packId)}`,
        },
        {
          label: "Daily orders metric definition",
          href: `/metadata/met-daily-orders?pack=${encodeURIComponent(packId)}`,
        },
      ],
    };
  }

  if (isDataValueQuestion(query)) {
    return {
      summary:
        "This tool searches the Metalcraft catalog and policies — it does not query live warehouse row counts.",
      answer: [
        "For operational counts such as “orders yesterday”, open the metric definition (sample synthetic values) or request access to fact_orders / the operations dashboard. ",
        "Label: sample workspace — numbers in metrics.json are illustrative only.",
      ].join(""),
      confidence: 0.9,
      sources: uniqueByUrl([
        {
          title: "metric: daily orders (sample)",
          url: `/api/context/metrics/met-daily-orders?pack=${encodeURIComponent(packId)}`,
        },
        {
          title: "fact_orders table",
          url: `/metadata/tbl-orders?pack=${encodeURIComponent(packId)}`,
        },
        {
          title: "operations_control_tower dashboard",
          url: `/metadata/dash-operations?pack=${encodeURIComponent(packId)}`,
        },
      ]),
      nextSteps: [
        "Read met-daily-orders definition and owner",
        "Request access to fact_orders if you need row-level previews",
      ],
      nextActions: [
        {
          label: "Open daily orders metric",
          href: `/metadata?pack=${encodeURIComponent(packId)}&q=daily+orders`,
        },
      ],
    };
  }

  const topic = detectTopic(query);

  if (topic === "pii") {
    // PII assets live in the enterprise analytics pack — answer like the orders fixture.
    const piiPack = ORDERS_PACK_ID;
    return {
      summary:
        "These catalog assets contain PII. Each needs an access request before use:",
      answer: [
        "dim_customer_profile — needs analyst access with marketing or analytics purpose (owner approval). ",
        "consent_log — needs privacy-office approval for marketing use. ",
        "POST /api/v2/customers/export — needs CRM owner approval (HITL for analyst marketing). ",
        "Open an asset to submit a request, then track it in My requests.",
      ].join(""),
      confidence: 0.88,
      sources: uniqueByUrl([
        {
          title: "dim_customer_profile",
          url: `/metadata/tbl-customer-profile?pack=${encodeURIComponent(piiPack)}`,
        },
        {
          title: "consent_log",
          url: `/metadata/tbl-consent?pack=${encodeURIComponent(piiPack)}`,
        },
        {
          title: "POST /api/v2/customers/export",
          url: `/metadata/api-customer-export?pack=${encodeURIComponent(piiPack)}`,
        },
      ]),
      nextSteps: [
        "Open customer_profile to request access",
        "Review consent_log terms before marketing use",
        "Track your request in My requests",
      ],
      nextActions: [
        {
          label: "View customer_profile",
          href: assetRequestHref(
            "tbl-customer-profile",
            piiPack,
            "marketing",
            "analyst"
          ),
        },
        {
          label: "See all PII assets",
          href: catalogKeywordHref("PII", piiPack),
        },
      ],
    };
  }

  if (topic === "lineage") {
    const lineagePack = ORDERS_PACK_ID;
    return {
      summary:
        "dim_customer_profile upstream assets from lineage (not field-level PII):",
      answer: [
        "Upstream of dim_customer_profile: analytics schema (sch-analytics). ",
        "That mart feeds customer profile, consent_log, payment_events, and orders. ",
        "Open dim_customer_profile to inspect the lineage graph, or open sch-analytics to see downstream tables.",
      ].join(""),
      confidence: 0.88,
      sources: uniqueByUrl([
        {
          title: "dim_customer_profile",
          url: `/metadata/tbl-customer-profile?pack=${encodeURIComponent(lineagePack)}`,
        },
        {
          title: "analytics",
          url: `/metadata/sch-analytics?pack=${encodeURIComponent(lineagePack)}`,
        },
      ]),
      nextSteps: [
        "Open customer_profile lineage on the asset page",
        "Browse the analytics database asset",
        "Request access if you need to query the table",
      ],
      nextActions: [
        {
          label: "View customer_profile",
          href: `/metadata/tbl-customer-profile?pack=${encodeURIComponent(lineagePack)}`,
        },
        {
          label: "View analytics database",
          href: `/metadata/db-analytics?pack=${encodeURIComponent(lineagePack)}`,
        },
      ],
    };
  }

  if (topic === "orders") {
    // Orders assets live in the enterprise analytics pack — never agri glossary.
    const ordersPack = ORDERS_PACK_ID;
    return {
      summary: "Here are the order-related APIs and datasets in the catalog:",
      answer: [
        "The catalog contains several order-related assets: ",
        "GET /api/v2/orders (the main orders API), ",
        "fact_orders (orders fact table), ",
        "and operations_control_tower (BI dashboard for order metrics). ",
        "You can explore these in the catalog or request access from the metadata detail page.",
      ].join(""),
      confidence: 0.88,
      sources: uniqueByUrl([
        {
          title: "GET /api/v2/orders",
          url: `/metadata/api-orders?pack=${encodeURIComponent(ordersPack)}`,
        },
        {
          title: "fact_orders",
          url: `/metadata/tbl-orders?pack=${encodeURIComponent(ordersPack)}`,
        },
        {
          title: "operations_control_tower",
          url: `/metadata/dash-operations?pack=${encodeURIComponent(ordersPack)}`,
        },
      ]),
      nextSteps: [
        "Open an asset to see its schema and lineage",
        "Request access if you need permission",
        "Track your request in My requests",
      ],
      nextActions: [
        {
          label: "View orders API",
          href: `/metadata/api-orders?pack=${encodeURIComponent(ordersPack)}`,
        },
        {
          label: "See all orders data",
          href: catalogKeywordHref("orders", ordersPack),
        },
      ],
    };
  }

  if (isEnglishDominantQuery(query)) {
    return {
      summary: `No direct catalog match for "${query}". Use manual search to cross-check assets and metadata.`,
      answer: [
        "I did not find a direct hit in the offline knowledge pack for that question. ",
        "This showcase uses synthetic fixtures—not enterprise authorization decisions. ",
        "Use the buttons below to open catalog or metadata search with your query prefilled.",
      ].join(""),
      confidence: 0.72,
      outcome: "no_result",
      sources: uniqueByUrl([
        {
          title: "Catalog cross-check (demo)",
          url: catalogKeywordHref(query),
        },
        {
          title: "Metadata cross-check (demo)",
          url: metadataKeywordHref(query, packId),
        },
      ]),
      nextSteps: [
        "Refine scope or constraints in a follow-up question",
        "Open catalog search with the same query",
        "Browse metadata assets for lineage and access paths",
      ],
      nextActions: [
        {
          label: "Search catalog for this query",
          href: catalogKeywordHref(query),
        },
        {
          label: "Search metadata assets",
          href: metadataKeywordHref(query, packId),
        },
      ],
    };
  }

  return {
    summary: framedSummary(
      query,
      `示範 · 尚無直接命中，建議從目錄與 metadata 交叉驗證「${query}」。`
    ),
    answer: [
      "目前知識庫沒有直接命中。建議先釐清範圍，再從 catalog 與 metadata 交叉驗證；",
      "下方按鈕可帶你進入搜尋。此為 public showcase——回覆為合成 fixture，",
      "不是企業級授權答案。",
    ].join(""),
    confidence: 0.72,
    outcome: "no_result",
    sources: uniqueByUrl([
      {
        title: "目錄交叉驗證（示範）",
        url: catalogKeywordHref(query),
      },
      {
        title: "資料資產交叉驗證（示範）",
        url: metadataKeywordHref(query, packId),
      },
    ]),
    nextSteps: [
      "補充你目前的情境限制或目標",
      "用下方按鈕開啟 catalog／metadata",
      "把答案轉成可執行任務清單",
    ],
    nextActions: [
      {
        label: "在目錄搜尋這句話",
        href: catalogKeywordHref(query),
      },
      {
        label: "在資料資產搜尋",
        href: metadataKeywordHref(query, packId),
      },
    ],
  };
}

function buildGroundedLuiResponse(
  query: string,
  hits: LocalDoc[],
  packId: string
): LuiResponse {
  const top = hits[0];
  const extraTitles = hits
    .slice(1)
    .map((h) => h.title ?? h.id)
    .join("、");
  const groundedAnswer = [
    `依領域知識（${top.kind ?? "doc"}），關於「${query}」：`,
    top.text,
    hits.length > 1 ? `另可參考：${extraTitles}。` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const sources = uniqueByUrl(
    hits.map((hit) => ({
      title: hit.title ?? hit.id,
      url: buildKnowledgeSourceUrl(hit, packId),
      source: hit.source,
    }))
  );

  const firstHref = sources[0]?.url ?? catalogKeywordHref(query);

  return {
    summary: framedSummary(
      query,
      `已依知識庫找到 ${hits.length} 筆與「${query}」相關的依據。`
    ),
    answer: groundedAnswer,
    confidence: Math.min(0.92, 0.7 + hits.length * 0.05),
    sources,
    nextSteps: [
      "開啟來源連結核對 glossary／敘事細節",
      "用關鍵字在目錄與資料資產交叉驗證",
      "需要權限時走 access-request 示範路徑",
    ],
    nextActions: [
      { label: "開啟這筆來源", href: firstHref },
      { label: "在目錄繼續（僅關鍵字）", href: catalogKeywordHref(query) },
      {
        label: "追蹤我的申請",
        href: MY_REQUESTS_HREF,
      },
    ],
  };
}

/**
 * Extract search keywords from a natural language query.
 * Used for "Continue in catalog" links to show relevant results.
 */
export function extractCatalogKeywords(query: string): string {
  const q = query.toLowerCase();
  // Specific asset/domain keywords take priority
  if (/\borders\b|訂單/.test(q)) return "orders";
  if (/pii|個資|敏感/.test(q)) return "PII";
  if (/customer_profile|顧客|客戶/.test(q)) return "customer_profile";
  if (/lineage|血緣|上游/.test(q)) return "lineage";
  if (/api/i.test(q) && /dataset/i.test(q)) return "API";
  // Fall back to first significant noun phrase
  const words = query
    .replace(/[?？。，,!！]/g, "")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 2 &&
        !/^(the|and|or|is|are|what|how|find|get|show|related|to|about|a|an|in|on|for|with)$/i.test(
          w
        )
    );
  return words.slice(0, 2).join(" ") || query;
}

/**
 * Check if a query is a catalog/asset search intent that should use fixtures.
 * These queries want to find specific data assets, not glossary definitions.
 */
function isCatalogSearchIntent(query: string): boolean {
  const q = query.toLowerCase();
  // Prefer fixtures for catalog/asset lookups (avoid glossary-first answers).
  if (q.includes("訂單") || /\borders\b/.test(q)) return true;
  const mentionsAsset = /(api|dataset|table|data)/.test(q);
  if (!mentionsAsset) return false;
  return (
    q.includes("find ") ||
    q.includes("search") ||
    q.includes("related") ||
    q.includes("about")
  );
}

/**
 * Filter RAG hits to exclude glossary terms when the query is a catalog search.
 * This prevents glossary definitions from outranking actual data assets.
 */
function filterHitsForCatalogSearch(
  hits: LocalDoc[],
  isCatalogIntent: boolean
): LocalDoc[] {
  if (!isCatalogIntent) return hits;
  // For catalog search intent, deprioritize glossary hits unless they're highly relevant
  return hits.filter(
    (hit) =>
      hit.kind !== "glossary" ||
      (hit.title?.toLowerCase().includes("order") ?? false)
  );
}

export function buildLuiResponse(
  query: string,
  options: BuildLuiOptions = {}
): LuiResponse {
  const hits = options.ragHits ?? [];
  const packId = options.packId ?? "metalcraft-studio";

  // For catalog/asset search intent, prefer fixtures over glossary hits
  const catalogIntent = isCatalogSearchIntent(query);
  const topic = detectTopic(query);

  // Homepage samples (orders / PII / lineage) always use enterprise fixtures.
  if (topic === "orders" || topic === "pii" || topic === "lineage") {
    return buildQueryAwareFixture(query, ORDERS_PACK_ID);
  }

  // Filter out irrelevant glossary hits for catalog searches
  const filteredHits = filterHitsForCatalogSearch(hits, catalogIntent);

  if (filteredHits.length > 0) {
    return buildGroundedLuiResponse(query, filteredHits, packId);
  }

  return buildQueryAwareFixture(query, packId);
}

export function splitToTokens(text: string) {
  return text.split(" ");
}
