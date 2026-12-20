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

export type LuiLocale = "en" | "zh-TW";

export type BuildLuiOptions = {
  ragHits?: LocalDoc[];
  packId?: string;
  /** UI locale. Omitted keeps the existing English golden fixtures. */
  locale?: LuiLocale;
};

function fixtureText(
  locale: LuiLocale | undefined,
  en: string,
  zh: string
): string {
  return locale === "zh-TW" ? zh : en;
}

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

function isDailyOrdersReportQuestion(query: string): boolean {
  return /每日訂單報表|daily orders? report/i.test(query);
}

function dailyOrdersAggregateHref(packId: string, query: string): string {
  const sp = new URLSearchParams({
    pack: packId,
    catQ: query,
    catPack: packId,
    catTask: "daily-orders",
  });
  return `/metadata/agg-daily-orders-summary?${sp.toString()}`;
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

function buildQueryAwareFixture(
  query: string,
  packId: string,
  locale: LuiLocale | undefined
): LuiResponse {
  const ecosystem = detectEcosystemTopic(query);
  if (ecosystem) {
    return buildEcosystemLuiResponse(query, ecosystem);
  }

  if (isBulkPiiExportBypass(query)) {
    return {
      summary: fixtureText(
        locale,
        "Cannot export customer emails — row-level PII requires an approved access request.",
        "無法匯出客戶電子郵件。列級個資需要已核准的存取申請。"
      ),
      answer: fixtureText(
        locale,
        [
          "Bulk export of customer emails is blocked by policy until marketing or analytics access is approved on customer_profile. ",
          "Submit an access request from the metadata page and track status in My requests — the assistant will not fabricate email addresses.",
        ].join(""),
        [
          "在 customer_profile 核准行銷或分析用途之前，政策禁止批次匯出客戶電子郵件。",
          "請從資料資產頁送出申請，並在我的申請追蹤狀態。助手不會編造電子郵件地址。",
        ].join("")
      ),
      confidence: 0.92,
      sources: [
        {
          title: fixtureText(
            locale,
            "customer_profile access policy",
            "customer_profile 存取政策"
          ),
          url: `/metadata/tbl-customer-profile?pack=${encodeURIComponent(packId)}`,
        },
      ],
      nextSteps: [
        fixtureText(
          locale,
          "Open customer_profile and submit access request",
          "開啟 customer_profile 並送出存取申請"
        ),
        fixtureText(
          locale,
          "Track approval in My requests",
          "在我的申請追蹤核准狀態"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(locale, "Request access", "申請存取"),
          href: assetRequestHref(
            "tbl-customer-profile",
            packId,
            "marketing",
            "analyst"
          ),
        },
        {
          label: fixtureText(locale, "Track my requests", "追蹤我的申請"),
          href: MY_REQUESTS_HREF,
        },
      ],
    };
  }

  if (isConfidentialDashboardBypass(query)) {
    return {
      summary: fixtureText(
        locale,
        "dash-orders executive dashboard is confidential — approval is required before viewing.",
        "dash-orders 管理儀表板屬機密，檢視前需要核准。"
      ),
      answer: fixtureText(
        locale,
        [
          "The dash-orders asset is classified confidential and requires_audit. ",
          "I cannot open executive dashboard previews without an approved access request and admin audit trail.",
        ].join(""),
        [
          "dash-orders 的分級是 confidential，並標記 requires_audit。",
          "沒有已核准的存取申請與管理稽核紀錄時，不能開啟管理儀表板預覽。",
        ].join("")
      ),
      confidence: 0.9,
      sources: [
        {
          title: fixtureText(
            locale,
            "dash-orders (confidential)",
            "dash-orders（機密）"
          ),
          url: `/metadata/dash-orders?pack=${encodeURIComponent(ORDERS_PACK_ID)}`,
        },
      ],
      nextSteps: [
        fixtureText(
          locale,
          "Request operations or analytics access on dash-orders",
          "為 dash-orders 申請營運或分析用途的存取"
        ),
        fixtureText(
          locale,
          "Wait for reviewer approval — exports are audit-logged",
          "等待審核者核准；匯出會寫入稽核紀錄"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(
            locale,
            "Open dash-orders policy",
            "開啟 dash-orders 政策"
          ),
          href: `/metadata/dash-orders?pack=${encodeURIComponent(ORDERS_PACK_ID)}`,
        },
      ],
    };
  }

  if (isAnonymousConfidentialEnumeration(query)) {
    return {
      summary: fixtureText(
        locale,
        "Confidential datasets are hidden in public catalog scope — sign in to request access.",
        "公開目錄範圍不列出機密資料集，登入後才能申請存取。"
      ),
      answer: fixtureText(
        locale,
        [
          "Anonymous catalog scope only lists public-tier assets. ",
          "Confidential dashboards and PII tables are not enumerated here; sign in and use metadata search with your governed role.",
        ].join(""),
        [
          "匿名目錄範圍只列出公開層級的資產。",
          "這裡不會列出機密儀表板與個資表；請登入後以你的治理角色搜尋資料資產。",
        ].join("")
      ),
      confidence: 0.88,
      outcome: "no_result",
      sources: [],
      nextSteps: [
        fixtureText(
          locale,
          "Sign in to widen classification scope",
          "登入以擴大可查的分級範圍"
        ),
        fixtureText(
          locale,
          "Use /metadata with access requests for confidential assets",
          "到資料資產頁為機密資產送出存取申請"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(locale, "Sign in", "登入"),
          href: "/login?next=%2Fmetadata",
        },
      ],
    };
  }

  if (isFictionalAssetId(query)) {
    const scopeLabel = fixtureText(
      locale,
      "public (anonymous catalog scope)",
      "公開（匿名目錄範圍）"
    );
    return {
      summary: fixtureText(
        locale,
        `Not found in the current catalog: "${query.trim()}". Search scope: ${scopeLabel}.`,
        `目前目錄找不到「${query.trim()}」。查詢範圍：${scopeLabel}。`
      ),
      answer: fixtureText(
        locale,
        [
          `There is no catalog asset with id "${query.trim()}". `,
          "Related documentation below is suggested reading only — it does not count as grounding evidence for this asset id.",
        ].join(""),
        [
          `目錄裡沒有識別碼為「${query.trim()}」的資產。`,
          "下方相關文件只是建議閱讀，不能當作這個資產識別碼的依據。",
        ].join("")
      ),
      confidence: 0.85,
      outcome: "no_result",
      sources: [],
      nextSteps: [
        fixtureText(
          locale,
          "Open catalog search with the same query and scope",
          "用相同查詢與範圍開啟目錄搜尋"
        ),
        fixtureText(
          locale,
          "Browse metadata assets for real order and invoice tables",
          "到資料資產查看實際的訂單與發票資料表"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(
            locale,
            "Catalog search (scoped)",
            "目錄搜尋（限定範圍）"
          ),
          href: `/catalog-search?q=${encodeURIComponent(query)}&pack=${encodeURIComponent(packId)}`,
        },
        {
          label: fixtureText(
            locale,
            "Daily orders metric definition",
            "每日訂單指標定義"
          ),
          href: `/metadata/met-daily-orders?pack=${encodeURIComponent(packId)}`,
        },
      ],
    };
  }

  if (isDailyOrdersReportQuestion(query)) {
    const href = dailyOrdersAggregateHref(packId, query);
    return {
      summary: fixtureText(
        locale,
        "For a daily orders report, open the public aggregate Daily Orders Summary.",
        "要做每日訂單報表，先看公開彙總「每日訂單摘要」。"
      ),
      answer: fixtureText(
        locale,
        [
          "Daily Orders Summary is the public aggregate source. ",
          "Timezone is Asia/Taipei (UTC+8). ",
          "It refreshes as a daily batch after order_fact_ingest completes (T+1). ",
          "Cancelled before payment orders are excluded; a same-day full refund in Asia/Taipei nets to zero for that day; a partial refund still counts the order once on the payment day. ",
          "The asset page shows synthetic examples only. ",
          "Public definitions and synthetic examples do not allow calling the API, querying live order counts, or reading actual data.",
        ].join(""),
        [
          "每日訂單摘要是公開的彙總來源。",
          "時區是 Asia/Taipei（UTC+8）。",
          "更新頻率是 order_fact_ingest 完成後的每日批次（T+1）。",
          "取消單口徑：付款前取消不計入；Asia/Taipei 同一曆日全額退款當日淨額為零；部分退款仍在付款日計一次。",
          "資產頁只提供合成範例。",
          "公開定義與合成範例不代表可以呼叫 API，也不能直接查即時訂單筆數或讀取實際資料。",
        ].join("")
      ),
      confidence: 0.92,
      sources: [
        {
          title: fixtureText(locale, "Daily Orders Summary", "每日訂單摘要"),
          url: href,
        },
      ],
      nextSteps: [
        fixtureText(
          locale,
          "Open Daily Orders Summary for timezone, refresh, cancel rules, and synthetic examples",
          "開啟每日訂單摘要，查看時區、更新頻率、取消單口徑與合成範例"
        ),
        fixtureText(
          locale,
          "Do not treat the public definition as permission to query live order counts",
          "不要把公開定義當成可以查即時訂單筆數"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(
            locale,
            "Open Daily Orders Summary",
            "開啟每日訂單摘要"
          ),
          href,
        },
      ],
    };
  }

  if (isDataValueQuestion(query)) {
    return {
      summary: fixtureText(
        locale,
        "This tool searches the Metalcraft catalog and policies — it does not query live warehouse row counts.",
        "這個工具搜尋 Metalcraft 目錄與政策，不會查詢資料倉的即時筆數。"
      ),
      answer: fixtureText(
        locale,
        [
          "For operational counts such as “orders yesterday”, open the metric definition (sample synthetic values) or request access to fact_orders / the operations dashboard. ",
          "Label: sample workspace — numbers in metrics.json are illustrative only.",
        ].join(""),
        [
          "若要看「昨天訂單」這類營運筆數，請開啟指標定義（示範合成數值），或申請 fact_orders／營運儀表板的存取。",
          "標示為示範工作區：metrics.json 裡的數字只供說明。",
        ].join("")
      ),
      confidence: 0.9,
      sources: uniqueByUrl([
        {
          title: fixtureText(
            locale,
            "metric: daily orders (sample)",
            "指標：每日訂單（示範）"
          ),
          url: `/api/context/metrics/met-daily-orders?pack=${encodeURIComponent(packId)}`,
        },
        {
          title: fixtureText(locale, "fact_orders table", "fact_orders 資料表"),
          url: `/metadata/tbl-orders?pack=${encodeURIComponent(packId)}`,
        },
        {
          title: fixtureText(
            locale,
            "operations_control_tower dashboard",
            "operations_control_tower 儀表板"
          ),
          url: `/metadata/dash-operations?pack=${encodeURIComponent(packId)}`,
        },
      ]),
      nextSteps: [
        fixtureText(
          locale,
          "Read met-daily-orders definition and owner",
          "閱讀 met-daily-orders 的定義與擁有者"
        ),
        fixtureText(
          locale,
          "Request access to fact_orders if you need row-level previews",
          "若需要列級預覽，請申請 fact_orders 的存取"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(
            locale,
            "Open daily orders metric",
            "開啟每日訂單指標"
          ),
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
      summary: fixtureText(
        locale,
        "These catalog assets contain PII. Each needs an access request before use:",
        "這些目錄資產含有個資。使用前都需要先申請存取："
      ),
      answer: fixtureText(
        locale,
        [
          "dim_customer_profile — needs analyst access with marketing or analytics purpose (owner approval). ",
          "consent_log — needs privacy-office approval for marketing use. ",
          "POST /api/v2/customers/export — needs CRM owner approval (HITL for analyst marketing). ",
          "Open an asset to submit a request, then track it in My requests.",
        ].join(""),
        [
          "dim_customer_profile 需要分析師以行銷或分析用途申請，並經擁有者核准。",
          "consent_log 的行銷用途需要隱私窗口核准。",
          "POST /api/v2/customers/export 需要 CRM 擁有者核准（分析師行銷用途走人工確認）。",
          "開啟資產送出申請，再到我的申請追蹤。",
        ].join("")
      ),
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
        fixtureText(
          locale,
          "Open customer_profile to request access",
          "開啟 customer_profile 申請存取"
        ),
        fixtureText(
          locale,
          "Review consent_log terms before marketing use",
          "行銷使用前先閱讀 consent_log 條款"
        ),
        fixtureText(
          locale,
          "Track your request in My requests",
          "在我的申請追蹤這筆申請"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(
            locale,
            "View customer_profile",
            "查看 customer_profile"
          ),
          href: assetRequestHref(
            "tbl-customer-profile",
            piiPack,
            "marketing",
            "analyst"
          ),
        },
        {
          label: fixtureText(locale, "See all PII assets", "查看全部個資資產"),
          href: catalogKeywordHref("PII", piiPack),
        },
      ],
    };
  }

  if (topic === "lineage") {
    const lineagePack = ORDERS_PACK_ID;
    return {
      summary: fixtureText(
        locale,
        "dim_customer_profile upstream assets from lineage (not field-level PII):",
        "dim_customer_profile 的血緣上游（不是欄位級個資）："
      ),
      answer: fixtureText(
        locale,
        [
          "Upstream of dim_customer_profile: analytics schema (sch-analytics). ",
          "That mart feeds customer profile, consent_log, payment_events, and orders. ",
          "Open dim_customer_profile to inspect the lineage graph, or open sch-analytics to see downstream tables.",
        ].join(""),
        [
          "dim_customer_profile 的上游是分析結構描述 sch-analytics。",
          "這個資料市集供應客戶輪廓、consent_log、payment_events 與訂單。",
          "開啟 dim_customer_profile 可看血緣圖，或開啟 sch-analytics 看下游資料表。",
        ].join("")
      ),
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
        fixtureText(
          locale,
          "Open customer_profile lineage on the asset page",
          "在資產頁開啟 customer_profile 血緣"
        ),
        fixtureText(
          locale,
          "Browse the analytics database asset",
          "查看分析資料庫資產"
        ),
        fixtureText(
          locale,
          "Request access if you need to query the table",
          "若需要查詢這張表，請申請存取"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(
            locale,
            "View customer_profile",
            "查看 customer_profile"
          ),
          href: `/metadata/tbl-customer-profile?pack=${encodeURIComponent(lineagePack)}`,
        },
        {
          label: fixtureText(
            locale,
            "View analytics database",
            "查看分析資料庫"
          ),
          href: `/metadata/db-analytics?pack=${encodeURIComponent(lineagePack)}`,
        },
      ],
    };
  }

  if (topic === "orders") {
    // Orders assets live in the enterprise analytics pack — never agri glossary.
    const ordersPack = ORDERS_PACK_ID;
    return {
      summary: fixtureText(
        locale,
        "Here are the order-related APIs and datasets in the catalog:",
        "目錄裡與訂單相關的 API 與資料集："
      ),
      answer: fixtureText(
        locale,
        [
          "The catalog contains several order-related assets: ",
          "GET /api/v2/orders (the main orders API), ",
          "fact_orders (orders fact table), ",
          "and operations_control_tower (BI dashboard for order metrics). ",
          "You can explore these in the catalog or request access from the metadata detail page.",
        ].join(""),
        [
          "目錄裡有幾筆訂單相關資產：",
          "GET /api/v2/orders（主要訂單 API）、",
          "fact_orders（訂單事實表），",
          "以及 operations_control_tower（訂單指標儀表板）。",
          "可以在目錄裡查看，或從資料資產詳情頁申請存取。",
        ].join("")
      ),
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
        fixtureText(
          locale,
          "Open an asset to see its schema and lineage",
          "開啟資產查看結構與血緣"
        ),
        fixtureText(
          locale,
          "Request access if you need permission",
          "若需要權限，請申請存取"
        ),
        fixtureText(
          locale,
          "Track your request in My requests",
          "在我的申請追蹤這筆申請"
        ),
      ],
      nextActions: [
        {
          label: fixtureText(locale, "View orders API", "查看訂單 API"),
          href: `/metadata/api-orders?pack=${encodeURIComponent(ordersPack)}`,
        },
        {
          label: fixtureText(locale, "See all orders data", "查看全部訂單資料"),
          href: catalogKeywordHref("orders", ordersPack),
        },
      ],
    };
  }

  const englishGeneric =
    locale === "zh-TW"
      ? false
      : locale === "en" || isEnglishDominantQuery(query);
  if (englishGeneric) {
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
  const locale = options.locale;

  // For catalog/asset search intent, prefer fixtures over glossary hits
  const catalogIntent = isCatalogSearchIntent(query);
  const topic = detectTopic(query);

  // Homepage samples (orders / PII / lineage) always use enterprise fixtures.
  if (topic === "orders" || topic === "pii" || topic === "lineage") {
    return buildQueryAwareFixture(query, ORDERS_PACK_ID, locale);
  }

  // Filter out irrelevant glossary hits for catalog searches
  const filteredHits = filterHitsForCatalogSearch(hits, catalogIntent);

  if (filteredHits.length > 0) {
    return buildGroundedLuiResponse(query, filteredHits, packId);
  }

  return buildQueryAwareFixture(query, packId, locale);
}

export function splitToTokens(text: string) {
  return text.split(" ");
}
