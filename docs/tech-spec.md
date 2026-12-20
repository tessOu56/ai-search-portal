# As-Built Technical Product Specification — ai-search-portal

**類型**：reference（as-built, code-first）  
**語言**：繁體中文敘述 + English 技術名詞  
**權威來源**：本文件僅描述本 repo 內可驗證的程式、路由、套件與指令；產品路線與票務 SSOT 不在此 repo（見 `AGENTS.md`、`docs/RESUME-DEMO.md`）。

---

## 1. Product Scope & System Architecture

### 1.1 產品範圍

`ai-search-portal` 是 **資訊系統聚合入口（portal skeleton）**：在單一 React Router 應用中提供：

- **AI 工作區 / LUI chat**（離線 `@ai-search-portal/agent-core` fixture 或選用之 `AGENT_RUNTIME_URL` 分散式 SSE）
- **企業型 catalog / metadata 搜尋與資產詳情**（context pack 驅動）
- **治理（governance）**：OPA 政策評估、HITL access request 生命週期、audit 匯出
- **開發者 / marketing 頁面**（design system、`@is_tess/components`）

預設開發與 CI **mock-first、可完全離線**；真實 LLM、外部 Items API、Langfuse 等皆為 opt-in（`AGENTS.md` Cursor Cloud 小節）。

### 1.2 執行拓撲（as-built）

| Plane                                        | 技術                                                                             | 進入點 / 設定                                                                                                                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Primary BFF + UI**                         | React Router 7 Framework Mode、Vite 8、React 19                                  | `pnpm run dev` → `http://localhost:5173/`；路由 `app/routes/*`                                                                                                                                                   |
| **Cloudflare Workers（production，`main`）** | `wrangler.jsonc`、`workers/app.ts`、D1 binding `PORTAL_DB`                       | 正式網址 `https://ai.tess-portfolio.workers.dev`；`pnpm run preview` / `pnpm run deploy`；`isWorkersRuntime()`（`app/shared/runtime.server.ts`）。所有變動先上該分支的 Vercel preview，檢驗通過後才更新 `main`。 |
| **Agent runtime（選用）**                    | `services/agent-runtime` Hono SSE                                                | `pnpm run dev:agent`（port 3002）；`AGENT_RUNTIME_URL` 設定時 BFF chat 轉發                                                                                                                                      |
| **Hono API（選用 / OpenAPI 參考）**          | `services/ai-search-api`                                                         | `pnpm run dev:api`（port 3001）；路徑集見 `specs/api/live-surface.yaml` `honoPaths`                                                                                                                              |
| **Workspace packages**                       | `packages/shared-contracts`、`packages/agent-core`、`packages/governance-domain` | `pnpm run build:contracts` 等；契約 Zod SoT                                                                                                                                                                      |

```mermaid
flowchart LR
  Browser["Browser"]
  BFF["Remix BFF app/routes/api.*"]
  AgentCore["@ai-search-portal/agent-core in-process"]
  AgentRT["agent-runtime optional"]
  Gov["governance-domain + D1 or memory"]
  Browser --> BFF
  BFF --> AgentCore
  BFF -.->|AGENT_RUNTIME_URL| AgentRT
  BFF --> Gov
```

#### 1.2.1 Cloudflare Worker edge guard & CPU budget（production `ai`）

Production Worker 進入點為 `workers/app.ts`（`wrangler.jsonc#main`），在呼叫 React Router / OpenNext SSR **之前**執行 `workers/edge-guard.ts`：

| 層級                                                                   | 行為                                                                                                            | 目的                                                                        |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Bulk AI crawler**（`GPTBot`、`CCBot`、`Bytespider`、`ClaudeBot` 等） | 除 `/robots.txt`、`/sitemap.xml`、`/llms.txt`、`/api/site-meta` 外一律 **429** + `Retry-After` / `X-Robots-Tag` | 避免 GPTBot 類爬蟲以百萬級請求觸發 Free tier `exceededCpu`（~10ms CPU/req） |
| **一般 bot** + **crawl-trap URL**                                      | `/catalog-search?*`、`/metadata?*`、`/login` → **403** + `noindex`                                              | 阻斷組合式 faceted URL 無限爬取                                             |
| **合法搜尋引擎**                                                       | 允許 **無 query** 的 `/`、`/catalog-search`、`/metadata`                                                        | 保留 canonical SEO                                                          |
| **Anonymous GET cache**                                                | 無 `Cookie`、無 query 的 `/`、`/metadata`、`/catalog-search` → `caches.default` **60s**                         | 降低重複 SSR CPU                                                            |

HTML / SEO 互補（仍走 SSR，供真人與允許的 bot）：

- `app/routes/robots[.]txt.ts`：`Disallow` faceted 與 `/api/`（保留 `/api/site-meta`）；AI user-agent 全站 `Disallow`（允許 `llms.txt`）。
- Facet / 分頁連結：`rel="nofollow"`（`FacetChip`、`ResultsPagination` on catalog/metadata）。
- 帶 `searchParams` 的 catalog/metadata index：`meta robots noindex, follow`。
- Knowledge corpus：`buildPackKnowledgeCorpus` module-level cache（`app/services/knowledge-search.server.ts`）。

單元測試：`workers/edge-guard.test.ts`（Vitest `node` environment）。

### 1.3 Monorepo 與五層目錄

對齊 `docs/architecture/repo-layers.md`：

- **app**：`app/routes/*`（thin）、`app/root.tsx`、`app/entry.server.tsx`
- **features**：`app/features/*`（`*.hooks.ts` / `*.server.ts`）
- **components**：`app/components/{ui,shared,app}/*`
- **services**：`app/services/*`、`app/shared/*`（contracts re-export、`app/shared/api/paths.ts`）
- **infra（輕量）**：`labs/observability/*`、Sentry 掛點（`@sentry/react-router` dependency）

---

## 2. Feature-to-Technology Matrix

| Shipped 能力             | Frontend（檔案）                                                                             | Backend / Service / Data（檔案）                                                                                    | 選型與取捨                                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Workspace chat + SSE     | `app/components/shared/chat/ChatInterface.tsx`、`AssistantTurn.tsx`、`ChatRequestIdCopy.tsx` | `app/routes/api.chat.ts`、`app/services/chat-gateway.server.ts`、`packages/agent-core/src/stream.ts`                | EventSource 無法帶 header → `requestId` query + `X-Request-Id` echo；離線預設避免 LLM 成本與密鑰             |
| Catalog / knowledge 搜尋 | `app/features/catalogsearch/*`、`app/routes/catalog-search._index.tsx`                       | `app/services/knowledge-search.server.ts`、`app/routes/api.knowledge.search.ts`、`content/context-packs/*`          | Context pack 為可版本化語料；knowledge API 暫 Zod-only（`docs/product/metalcraft-knowledge.md`）             |
| Metadata 資產瀏覽        | `app/features/metadata/MetadataAssetDetailView.tsx`                                          | `app/services/metadata.server.ts`、`app/routes/api.metadata*.ts`、`app/routes/metadata.$assetId.tsx`                | 詳情頁 loader 厚、API 薄；存取申請可走 Remix action 或 JSON BFF                                              |
| Access request / review  | `app/features/accessrequests/AccessRequestPanels.tsx`                                        | `app/services/access-policy.server.ts`、`app/services/access-request-store.server.ts`、`packages/governance-domain` | OPA 評估 + 狀態機；Workers 上 D1，否則 in-memory seed（`app/test/datasets/v1/governance-applications.json`） |
| Audit 查詢 / 匯出        | `app/components/shared/governance/GovernanceExportActions.tsx`（等）                         | `app/routes/api.audit.ts`、`app/services/audit-log.server.ts`                                                       | Admin-only；`format=csv                                                                                      | json`attachment；memory + 可選`AUDIT_LOG_PATH` JSONL |
| Auth session             | `app/routes/login.tsx`                                                                       | `app/routes/api.auth.session.ts`、`app/services/auth.server.ts`                                                     | Fail-closed：`ADMIN_API_TOKEN` 必填；Bearer ↔ `portal_session` cookie                                        |
| Runtime diagnostics      | `app/components/shared/diagnostics/ApiErrorDiagnostics.tsx`                                  | `app/routes/api.health.ts`、`app/shared/observability/runtime-diagnostics.server.ts`                                | 不回傳 secret；`Cache-Control: no-store`                                                                     |
| MCP gateway（demo）      | —                                                                                            | `app/routes/api.mcp.gateway.ts`                                                                                     | Rate limit + HITL token；mock handlers `app/test/metadata-handlers.ts`                                       |
| Offline eval golden      | —                                                                                            | `labs/eval-runner`、`pnpm run eval:offline`                                                                         | 報告 `reports/eval-*.json`                                                                                   |

---

## 3. Auth, RBAC, Permission Scope & Governance Data Plane

### 3.1 身分邊界（不得由 request body 冒充）

- **契約**：`packages/shared-contracts/src/auth.contract.ts`（`principalSchema`、`authRoleSchema`）
- **實作**：`app/services/auth.server.ts`
  - Bearer token 對應 `admin` / `reviewer` / `requester`
  - 未設定 `ADMIN_API_TOKEN` → **503 `AUTH_NOT_CONFIGURED`**（fail-closed）
  - Session cookie：`SESSION_COOKIE_NAME = portal_session`

### 3.2 RBAC 與路由守門

- **共用守門**：`app/services/route-guard.server.ts` — `requirePrincipal(request, roles?)`、`rejectIfRateLimited`
- **Audit**：`app/routes/api.audit.ts` — **admin only**
- **Review**：`assertCanApproveApplication`（`app/services/auth.server.ts`）+ SoD（不可自審）
- **Rate limit**：`app/services/rate-limit.server.ts`（in-memory；`RATE_LIMIT_DISABLED=1` 測試用）

### 3.3 治理資料面

| 關注點              | 儲存模式                                | 程式位置                                                                             |
| ------------------- | --------------------------------------- | ------------------------------------------------------------------------------------ |
| Access applications | D1（Workers + `PORTAL_DB`）或 in-memory | `app/services/access-request-store.server.ts`、`packages/governance-domain`          |
| Audit events        | memory + optional JSONL + D1 同步       | `app/services/audit-log.server.ts`                                                   |
| Policy evaluation   | OPA bundle / mock                       | `app/services/access-policy.server.ts`、`pnpm run test:policies`                     |
| Idempotency         | D1 `idempotency_keys` 或 in-memory      | `rememberIdempotencyKeyAsync` / `resolveIdempotencyKeyAsync`（`D1IdempotencyIndex`） |

匯出：`GET /api/audit?format=csv|json`、`GET /api/metadata/access-requests?format=...`（requester 僅能匯出自己的列）。

### 3.4 Wave-3：Cursor 分頁與多維度 server-side 篩選（Audit + Access requests）

**契約**：`packages/shared-contracts/src/governance-list.contract.ts` — `governanceListMetaSchema`（`nextCursor` / `prevCursor` / `hasMore` / `totalMatched` / `appliedFilters`）、facet query（`action`、`status`→audit outcome、`actor`、`q`、`from`/`to`）、`limit` 1–100、`listMode=cursor` 或任一 facet/cursor 觸發 cursor mode。

**資料層**：

- Domain：`packages/governance-domain/src/cursor-list.ts` — opaque base64url cursor（`sortKey` + `id` tie-break）、`sliceCursorPage`
- App：`app/shared/governance/governance-cursor-list.server.ts` — in-memory / D1 讀出後 **server-side filter + deterministic slice**（audit 依 `at` desc；access 依 `updatedAt` desc）
- HTTP 集中：`app/services/governance-list.server.ts` — `queryAuditEventsForHttp` / `queryAccessApplicationsForHttp`；無 cursor/facet 時維持 **legacy** 回應形狀（audit `{ data, total }`；access 全量 `{ data }`）

**API**：

- `GET /api/audit`、`GET /api/metadata/access-requests` — cursor mode 下回 `meta`；`INVALID_CURSOR` / `INVALID_LIMIT` / `INVALID_QUERY` → **400** + `structuredApiErrorSchema` + **`X-Request-Id`**
- MSW：`app/test/metadata-handlers.ts` audit 仍用 `MOCK_AUDIT_EVENTS` fixture，但分頁邏輯與 production 相同 helper

**Frontend（URL-synced）**：

- `/access-requests/audit`、`/my-apis` — `GovernanceListControls` + `GovernanceCursorPagination`；`searchParams` 驅動 Remix loader（可分享、可 reload）
- 結構化錯誤：`ApiErrorDiagnostics` + i18n `governance.list.*`
- Reset：`GovernanceListControls` 連結 + **Escape** 鍵（非輸入焦點時）

**取捨**：

- Cursor 模式目前對 audit/access 採 **讀取上限後 filter**（demo 規模；D1 全表 cap 5k audit rows），非 DB 原生 keyset；換取與 in-memory seed 一致、實作可測
- Legacy `GET /api/audit?limit=` 允許 1–500；`limit=0` 或非法值 → **400 `INVALID_LIMIT`**；cursor mode 強制 1–100

### 3.5 後端讀取邊界與 Workers 耐久性（2026-12-18）

| 能力                | 行為                                                                                                                            | 主要檔案                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Metadata API scope  | `GET /api/metadata/:assetId` 與 `.../lineage` 與 UI loader 一致：匿名僅 `public` classification；越權以 **404** 回應（防 IDOR） | `app/services/metadata-scope.server.ts`、`api.metadata.$assetId*.ts` |
| Metadata rate limit | 與 knowledge 同級 bucket（60/min/IP）                                                                                           | `rate-limit.server.ts` → `metadata`                                  |
| Access submit 耐久  | Workers 上 idempotency、draft、`access_request.submit` audit 皆走 D1 async 路徑                                                 | `access-request-store.server.ts`、`access-policy.server.ts`          |
| D1 列損壞容錯       | `decision_json` / `terms_accepted_json` 解析失敗列略過，不拖垮整次 list                                                         | `packages/governance-domain/src/d1-repository.ts`                    |
| Pack cookie         | `POST` pack-select 僅接受 `sanitizePackId` 白名單                                                                               | `api.context.pack-select.ts`                                         |

**除錯**：

1. 確認 URL 含 `listMode=cursor` 或 facet 參數
2. Network 檢查 `meta.appliedFilters` 與 `400` body 的 `requestId`
3. Vitest：`app/test/routes/governance-cursor-list.route.test.ts`；E2E：`e2e/governance-cursor-list.spec.ts`

---

## 4. Observability, Request Tracing & Root-Cause Debugging

### 4.1 Correlation id 契約

- **Header**：`X-Request-Id`（常數 `CHAT_REQUEST_ID_HEADER`，`packages/shared-contracts/src/chat-request-id.ts`）
- **解析**：`resolveChatRequestId` / `resolveHttpRequestId`（`app/shared/observability/request-id.server.ts`）
- **結構化錯誤 JSON**：`structuredApiErrorSchema` — `{ error, code, requestId, timestamp }`（`packages/shared-contracts/src/observability.contract.ts`）
- **集中回應 helper**：`jsonApiResponse`、`jsonStructuredErrorResponse`；auth / rate-limit / JSON body 錯誤已接入

### 4.2 Chat 路徑（既有 + 延伸）

1. Browser 產生 UUID → `GET /api/chat?requestId=...`
2. `api.chat.ts` 記錄 `{"type":"chat.request",...}` 並在 SSE 回應 echo header
3. `agent-core` 在 `meta` / `final` 事件帶 `requestId`；tool HTTP 帶 `X-Request-Id`（`packages/agent-core/src/tools/execute.ts`）
4. Chat 案例說明：`docs/case-studies/ai-search-timeout.md`
5. Catalog search 跨層逾時案例（頁面 + harness）：`/case-study/search-timeout`、`pnpm run repro:search-timeout` → `reports/search-timeout-incident.json`

### 4.3 Governance / Audit API 路徑

1. 客戶端 `app/lib/governance-client.ts` 預設送 `X-Request-Id`
2. 失敗時回應含 `structuredApiErrorSchema`（401/403/429/413 等）
3. `logApiCorrelation` 結構化 log（無 PII）：例如 `api.access_request.submit`、`api.audit.list`
4. Audit 審核原因可含 `http_correlation:<uuid>`（`app/routes/api.metadata.access-requests.$requestId.review.ts`）

### 4.4 Runtime diagnostics

`GET /api/health`（`app/routes/api.health.ts`）回傳：

- `runtime.plane`：`node` | `workers`
- `runtime.storageMode`：`d1` | `memory` | `memory_jsonl`
- `runtime.authMode`：`bearer_and_session` | `not_configured`
- `runtime.agentMode`：`live_llm` | `offline_fixture`（依 `AGENT_RUNTIME_URL`）

### 4.5 UI 端排錯

| 情境                      | UI                                      | 檔案                                                          |
| ------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| Chat 逾時 / 失敗          | 可複製 request id                       | `ChatRequestIdCopy.tsx`、`AiFallbackPanel.tsx`                |
| Metadata 表單 action 失敗 | `ApiErrorDiagnostics` + `correlationId` | `MetadataAssetDetailView.tsx`、`metadata.$assetId.tsx` action |
| Governance list 400       | `ApiErrorDiagnostics` + `requestId`     | `AuditTrailPanel.tsx`、`AccessRequestPanels.tsx`（My APIs）   |
| 程式化 fetch              | `parseApiErrorResponse`                 | `app/shared/api/parse-api-error.ts`                           |

### 4.6 建議排錯流程（playbook）

1. 從 UI 複製 **Request ID**（或 Remix action 的 `correlationId`）
2. 對照瀏覽器 Network / 伺服器 log 中相同 `requestId`
3. Chat 問題：搜尋 `chat.request` / `chat.request.complete` JSON log
4. 治理問題：查 `api.access_request.*` log → `app/services/audit-log.server.ts` / `GET /api/audit`（admin）
5. 確認執行平面：`GET /api/health`（agentMode、storageMode、authMode）
6. 離線回歸：`pnpm run eval:offline` 對照 golden trace

---

### 4.7 Catalog search 跨層逾時（Browser → BFF middleware → upstream adapter）

| 層級             | 職責                                                                                                         | 主要檔案                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| Browser          | `fetch` + `X-Request-Id` / `requestId` query                                                                 | `SearchTimeoutCaseStudyPage.tsx`（developer surface）    |
| BFF middleware   | 結構化 log、`stageTimingsMs`、deadline + abort                                                               | `app/middleware/catalog-search-bff.server.ts`            |
| Upstream adapter | 可注入延遲的模擬搜尋服務；`legacy` vs `fixed` abort 傳播                                                     | `app/services/upstream-search-adapter.server.ts`         |
| HTTP             | `GET /api/catalog/search`                                                                                    | `app/routes/api.catalog.search.ts`                       |
| 可驗證輸出       | `content/case-studies/search-timeout-incident.json`（禁止手寫數字；須 `pnpm run repro:search-timeout` 再生） | `app/middleware/search-timeout-incident.harness.test.ts` |
| 敘事頁           | `/case-study/search-timeout`（footer 連結 `footer.case_study_search_timeout`）                               | `app/routes/case-study.search-timeout.tsx`               |

**環境（除錯注入）**：`UPSTREAM_SEARCH_INJECT_DELAY_MS`、`CATALOG_SEARCH_BFF_DEADLINE_MS`、`UPSTREAM_SEARCH_TIMEOUT_MS`、`CATALOG_SEARCH_TIMEOUT_FIX`（`0` = 重現修復前行為）。

**迴歸**：`app/services/upstream-search-adapter.server.test.ts`、`app/test/routes/api.catalog.search.route.test.ts`、`e2e/case-study-search-timeout.spec.ts`。

### 4.8 Electron Windows 桌面殼（`desktop/`）

- **隔離**：`desktop/` 自帶 `package.json`（**不在** root `pnpm-workspace`），不進 React Router / Workers bundle；Windows CI 於該目錄執行 `npm install` + `npm run pack:win`。
- **安全**：`contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`；`preload.mjs` 僅暴露唯讀 `portalDesktop.version`。
- **URL**：啟動 URL 與導航 allowlist 來自 `config/deployment-urls.mjs`（`PORTAL_APP_URL`）與 `config/desktop-allowlist.mjs`；外部 origin 以 `shell.openExternal` 開啟。
- **離線**：載入失敗 → `desktop/src/offline.html`。
- **建置**：`pnpm --filter @ai-search-portal/desktop run pack:win`；CI：`.github/workflows/desktop-windows.yml`（`workflow_dispatch` + `desktop/**` 變更）上傳 `.exe` artifact。
- **測試**：`scripts/desktop-allowlist.test.ts`。

## 4.1 Cross-app deployment URLs

- **Module**: `config/deployment-urls.mjs`（腳本與 app 共用；`config/plinth-storefront.mjs` 僅 re-export）。
- **Env（可選）**：`AI_SEARCH_BASE_URL` / `PUBLIC_AI_SEARCH_BASE_URL`、`STOREFRONT_BASE_URL` / `PUBLIC_STOREFRONT_BASE_URL`、`EVENT_PORTAL_BASE_URL` / `PUBLIC_EVENT_PORTAL_BASE_URL`、`PORTAL_APP_URL` / `PUBLIC_PORTAL_APP_URL`（Electron + 本機 dev 預設 `http://localhost:5173`）。尾端 `/` 以字串 `endsWith` 迴圈剥除（無 ReDoS regex）。
- **路徑常數**：`STOREFRONT_SHOP_PATH = '/shop'`；店鋪 browse 為 `buildStorefrontShopUrl(locale)` → `/{locale}/shop`（**禁止** `/market`）。
- **商品深鏈**：`buildStorefrontWorksUrl(locale, id|slug)`；catalog 列 `shopHref` 由 `app/shared/services/plinth-storefront-url.server.ts` 執行期組裝，不信賴 JSON 內硬編碼 origin。
- **Workers**：`wrangler.jsonc` `vars` 含上述 base URL 預設值；見 `.env.example`。

## 4.2 Plinth 公開索引與搜尋

- **語料**：`content/context-packs/metalcraft-studio/plinth-products.json`（`pnpm run sync:metalcraft-plinth-products` / `prebuild`）；來源快照 `content/vendor/metalcraft-public-product-catalog.snapshot.json`（含跨站驗收品 `prod-phy-18` 鹽埕碼頭錘紋戒）。
- **`scope=public`**：`getCatalogSearchViewModel` → `getPlinthPublicCatalogSearchViewModel`，僅 Plinth mirror 列；關鍵字含 `925`、`ring`、CJK 品名（如 `摺紋純銀戒指`）。
- **`?productId=` 契約**（Plinth / storefront 深鏈，優先於 `q` 關鍵字拼接）：
  - 路由：`/catalog-search`、`/en/search`、`/embed/search`（loader 共用 `parseCatalogSearchRequest`）。
  - 參數：`productId=<canonical id>`；可選 `source=plinth`、`scope=public`、`pack=metalcraft-studio`。
  - 解析：`resolvePlinthProductDeepLink` → `getPlinthProductById`；命中時單列結果 + `plinthProductDeepLink.status=resolved`。
  - **未同步 fallback**：ID 不在 mirror 時 `status=unsynced`，UI `data-testid=plinth-product-unsynced-notice`（明示 ID 未進公開資料集）+ 回 Plinth `/works/{id}` +「瀏覽公開目錄」—**不**顯示泛用「無符合商品」橫幅。
  - URL 建構：`buildCatalogSearchUrl({ productId, source, scope: 'public' })`；對外範例 `buildPortalPublicSearchUrl`（`app/shared/services/plinth-storefront-search.ts`）。
- **訪客 / AI 邊界 microcopy**：未登入時於首頁 Ask、聊天 Composer、目錄搜尋表單下顯示 `guest.boundary.catalogAi`（含 `guest-boundary-demo-login` 連至 `/login?next=`）。
- **驗收**（Vitest + Playwright）：`ring`、`925`、`摺紋純銀戒指`；`?source=plinth&productId=prod-phy-18`；`productId=non-existent-id` unsynced；E2E `e2e/guest-boundary-hint.spec.ts`。
- **除錯**：確認 `pnpm run check:metalcraft-plinth-products`；比對 `plinth-products.json` 是否含目標 `id`；無則更新 vendor 快照後 `pnpm run sync:metalcraft-plinth-products`。深鏈僅帶 `productId` 時勿依賴 `q` 是否含品名。

## 4.3 示範登入角色落地

- **Reviewer**：無 `next` → `/access-requests/review?sessionRole=owner`（`app/routes/login.tsx`）。
- **Admin**：無 `next` → `/access-requests/audit`；頂欄 `data-testid="topnav-admin-audit"`（`WorkspaceTopbar`）。

## 4.4 metalcraft-studio「每日訂單」導覽（P0）

- **Pack 鎖定（task context，非全站）**：首頁任務卡、`?task=daily-orders` 導覽、`pack=metalcraft-studio` 搜尋與 metadata 深鏈預設走 `GET /api/v2/orders` 生態（`api-orders` / `api-orders-status-public`），不靜默跳到 `enterprise-mau` 的 `GET /api/orders`。使用者仍可用 pack selector 手動切換。
- **目錄狀態回放**：`buildMetadataDetailHrefFromCatalog` 在 metadata URL 帶 `catQ` / `catType` / `catScope` / `catPack` / `catPage`；`buildReturnToCatalogHref` 還原搜尋（**禁止**用資產 full name 覆寫 `q`）。實作：`app/shared/navigation/catalog-return-context.ts`。
- **首頁任務語言**：`HomeDailyOrdersTasks` + `home.task.*`（看每日訂單數 / 串接 / 申請明細）。邊界句：`catalog.dailyOrders.boundary`（`task=daily-orders` 時 `DailyOrdersJourneyBoundary`）。
- **彙總資產**：`content/context-packs/metalcraft-studio/assets.json` → `agg-daily-orders-summary` + Zod `aggregateCatalogProfileSchema`；UI `AggregateCatalogProfileCard`；缺彙總時文案 `metadata.aggregate.missingAggregateFallback`（不引導「必須申請明細」）。
- **四態主裁決**（互斥 headline，與 loading/error 分離）：`resolveCatalogPrimaryVerdict` → `accessible` | `restricted_found` | `related_docs_only` | `empty`；`shouldSuppressCatalogEmptyTable` 避免「查無」與受限資產並存。UI：`CatalogPrimaryVerdictPanel`（`catalog-verdict-*` testid）。`product_scope_no_live_warehouse` 仍走 `EnterpriseCatalogStatePanel`。
- **三行權限卡**：`resolveAssetPermissionPreviewLines` + GenUI node `metadata-permission-preview`（`metadata-permission-preview` / `metadata-policy-simulator-disclaimer`）。Loader：`metadata.$assetId.tsx` 依 session + OPA 決策組字串鍵。
- **驗收**：Vitest `catalog-return-context.test.ts`、`catalog-primary-verdict.test.ts`、`asset-permission-preview.test.ts`；Playwright `e2e/daily-orders-metalcraft-journey.spec.ts`（含 mobile / tablet / 200% zoom smoke）。
- **除錯**：確認 pack cookie／`?pack=`；metadata 是否帶 `catQ`；`pnpm run build:contracts` 後資產 schema 是否 parse；E2E 先看 `catalog-verdict-restricted-found` 是否出現而非 `catalog.results.empty`。

## 4.6 P2：統一 AI／目錄四態主裁決、逾時韌性與跨頁契約

- **Metadata 返回目錄契約**：`CATALOG_RETURN_QUERY_KEYS` 新增 `catTask` / `catAudience`；`buildMetadataDetailHrefFromCatalog` 與 `buildReturnToCatalogHref` 還原 `task` / `audience`（與 `catQ` / `catPack` 同列）。實作：`app/shared/navigation/catalog-return-context.ts`。
- **跨站語系 handoff**：`parseCrossSiteLocaleFromSearchParams`（`eventLocale` / `lang` / `locale`）在 **無** `locale` cookie 時由 `getLocale` 套用，使 nx-playground `zh-TW` 深鏈首屏即為繁中 UI；手動語系切換仍優先 cookie。實作：`app/shared/i18n/cross-site-locale.ts`。
- **AI Q&A 與 catalog 共用四態**：`resolveCatalogPrimaryVerdict` 經 `app/services/chat-catalog-enrichment.server.ts` 注入 agent-core `enrichFixture`；`related_docs_only` → chat outcome `related_docs_only` + 文案「只有相關文件」／英語對句，**不**虛構數字。Stable SSE：`stableChatMetaSchema.catalogContext`（`pack` / `task` / `catalogPrimaryVerdict`）。
- **目錄逾時／降級（與 empty 分離）**：`?catalogExec=timeout|error` → 搜尋框下方立刻顯示 `CatalogSearchResiliencePanel`（保留 `pack` / `task` / `q`、重試與「在目錄搜尋繼續」）。與 `resolveCatalogPrimaryVerdict` 的 `empty` 互不混淆。
- **跨頁契約屬性**（E2E / trace）：`data-pack`、`data-asset-id`、`data-purpose`、`data-result-state` — `buildCrossPageContractAttrs`；掛於 `catalog-search-surface`、`catalog-verdict-*`、`ai-catalog-verdict-panel`、`metadata-asset-detail`。
- **驗收**：Vitest `catalog-return-context.test.ts`、`cross-site-locale.test.ts`、`chat-catalog-enrichment.test.ts`；Playwright `e2e/p2-ai-verdict-resilience.spec.ts`、`e2e/daily-orders-metalcraft-journey.spec.ts`、`e2e/p1-audience-provenance.spec.ts`。
- **除錯**：metadata URL 是否帶 `catTask`；catalog 返回是否還原 `task=`；AI SSE meta 是否含 `catalogContext`；跨站語系確認無 `locale` cookie 時 `eventLocale=zh-TW` 於 `/catalog-search` loader 生效。

## 4.5 P1：入口受眾分流與跨站資料來源捷徑

- **單一產品、雙受眾入口**（預設 **內部營運**，不覆寫 P0 `task=daily-orders` / pack 鎖定 / 四態主裁決 / 三行權限卡）：
  - URL：`?audience=internal-ops`（預設，可省略）| `external-partners`；與 `pack`、`task`、`q` 同時保留。
  - UI：`CatalogPortalAudienceEntry`（`catalog-portal-audience-entry`、`catalog-audience-internal-ops` / `catalog-audience-external-partners`）。
  - **內部營運**：`agg-daily-orders-summary`、血緣／My APIs 申請追蹤、示範登入 deep link（`resolvePortalAudienceHighlights`）。
  - **外部合作方**：`api-orders-status-public` 之 `publicPartnerApiProfile`（版本、路徑、合成 JSON、partner onboarding 步驟；**無** `data_admin` 角色切換）。
- **Plinth `?source=plinth&productId=` 直達資料來源**（`/catalog-search`、`/en/search`、`/embed/search` 共用 `parseCatalogSearchRequest`）：
  - 命中鏡像：`PlinthProductDataSourceShortcut`（`plinth-product-datasource-shortcut`）— 出處、索引時間、更新節奏、回 Plinth `/works/{id}`；保留單列結果列。
  - 未映射：`plinth-product-unsynced-notice`（禁止落成「0 筆」空白搜尋）。
- **nx-playground `?source=nx-playground&eventSource=`**：
  - 語料：`content/context-packs/ecosystem-glossary/nx-playground-event-sources.json`（八館 collector：`tfam-official`、`nact-tokyo`、`huashan1914`、`songshanculturalpark`、`mori-art-museum`、`teien-art-museum`、`mot-tokyo`、`2121-design-sight`）；契約 `nxPlaygroundEventSourcesFileSchema`（`officialVenueUrl`、`allowedOfficialHosts`、`freshnessMode: demo_snapshot | live_sync`、可選 `snapshotReferenceAt` / `lastSyncedAt`）。
  - 入口 URL：`buildEventPortalUrl`（`config/deployment-urls.mjs`，`EVENT_PORTAL_BASE_URL`）。可選 query：`eventId`（`^[a-zA-Z0-9_-]{1,120}$`）→ `/<eventLocale>/events/<eventId>`（預設 `zh-TW`，允許 `en`）；`officialUrl`（僅 `https:` 且 hostname 符合 collector `allowedOfficialHosts` 或其子網域）→ `nx-playground-official-page-link`，否則回退 `officialVenueUrl`。
  - UI：`NxPlaygroundEventSourceShortcut` + `nx-playground-back-event-portal`；`freshnessMode === demo_snapshot` 時標示「示範資料快照（無即時同步）」，僅 `live_sync` 且存在 `lastSyncedAt` 才顯示最後同步時間。未知 collector 仍顯示誠實說明與回活動入口連結。
- **Plinth 鏡像誠實標示**：`PlinthProductDataSourceShortcut` 將 `plinth-products.json` 索引日標為「示範資料快照（YYYY-MM-DD，非即時同步）」，非即時同步假裝為 live index。
- **驗收**：Vitest `nx-playground-event-source.contract.test.ts`、`nx-playground-provenance-shortcuts.test.tsx`、`catalog-portal-audience.test.ts`、`nx-playground-event-sources.test.ts`、`catalog-search-request.test.ts`；Playwright `e2e/p1-audience-provenance.spec.ts`（含八館 display name、`nact-tokyo` 官方展頁與 `event_ext_nact_shojo_manga` 回鏈）。
- **除錯**：確認 `source` / `productId` / `eventSource` / `eventId` / `officialUrl` 未被 `scope=public` 的 Plinth 瀏覽模式蓋過；跨站 origin 僅出自 `deployment-urls.mjs`；惡意外鏈應被 allowlist 拒絕並回退館方官網。

## 4.9 Desktop UX：metalcraft 導覽（live testing 四項修正）

- **`task=orders-integrate`（我要串接訂單）**：
  - 未帶 `audience` 時 loader `redirect` 至 `audience=external-partners`（`ordersIntegrateAudienceRedirectPath`）。
  - 目錄版面：搜尋結果表（API 列）在 `CatalogPortalAudienceEntry` **之前**；受眾分頁仍在結果後可切換。
  - 首頁 deep link 與 `HomeDailyOrdersTasks` 預設 `audience=external-partners` + `type=API`。
- **外部合作方 API 詳情**（`catAudience=external-partners` + `publicPartnerApiProfile`）：
  - Loader 略過 `metadata-permission-preview` GenUI；`MetadataAssetDetailView` 僅呈現 `PublicPartnerApiProfilePanel`（合成 JSON、onboarding），隱藏政策模擬器與內部申請面板。
  - `resolvePortalAudienceHighlights` 的 metadata 連結帶 `catType` / `catAudience`，`buildReturnToCatalogHref` 還原 `type` 與 `audience` 篩選。
- **我要申請明細（policy `blocked`）**：
  - 單一 eligibility：`resolveMetadataAccessEligibility`；`asset-permission-preview` 在 `blocked` 時用 `metadata.asset.permission.current.comboDenied`。
  - 頂部 `metadata-permission-preview` 與底部 `MetadataAccessBlockedCallout` 共用拒絕原因與下一步；隱藏 `access-request-cta` 與 `DatasetCatalogProfile` 的「開始申請」連結。
- **外部合作方目錄表（已登入亦然）**：
  - `filterMetadataAssetsForPortalAudience`：`audience=external-partners` 時 metadata 列僅保留 `publicPartnerApiProfile` 資產；Plinth／placeholder 列不混入。先取足夠的 metadata 再過濾，避免已登入空查詢時第一頁被內部 API 佔滿。
- **訪客 AI fallback → 目錄**：
  - `resolveCatalogFallbackFromQuery`（`app/shared/navigation/catalog-search-keywords.ts`）從 NL 抽出 `q`（如 `orders`），並保留／推斷 `pack` + `task`；`ChatInterface` 未登入分支帶 `catalogContext`；`AiFallbackPanel` 使用同一 helper。
  - 問答前先探 `/api/auth/session`：`401/403` 顯示需要登入；`503` 顯示服務未就緒，不寫成連線中斷。
  - 示範登入旗標開啟但角色權杖未設定時，`/login` 說明原因，主按鈕改為瀏覽公開目錄，不列出停用的角色鈕。
  - 無 locale cookie 時，`Accept-Language` 依品質值選語系；`zh-TW` 優先於後面的 `en`，中文問答進目錄維持繁中。
- **zh-TW 產品面**：
  - metadata 詳情／摘要卡／契約與 FAQ 段落改走 `metadata.contract.*`、`metadata.faq.*`、`metadata.summary.*` 等鍵；用途／角色下拉為繁中標籤。
- **精簡目錄首屏**：
  - 全域 `WorkspaceContextBar` 把示範資料與目前身份收成一行，細節可展開；`CatalogCompactStatusBar` 只留 pack。
  - 搜尋框在說明／受眾／篩選之前；第一筆可信來源以可點的 `catalog-recommended-result` 呈現：資產名稱最大，下一行說能看什麼，右側放標示過的合成範例。
  - 材質／拍賣篩選只在商品情境出現；零筆時搜尋框旁可清除關鍵字或條件。
  - 任務列與受眾切換放在第一筆結果之後。
- **詳情首屏**：
  - 資產標題先於權限；權限收成一行「文件｜資料｜目前身分」。
  - 彙總資產把時區、更新頻率、取消單口徑收成短列；欄位、血緣、政策模擬在後。
  - `blocked` 時摘要徽章、FAQ 與「開始申請」連結一致，不再一邊說不能申請一邊引導送出。
- **驗收**：Vitest `catalog-journey.test.ts`、`metadata-access-eligibility.test.ts`、`catalog-search-request.test.ts`、`asset-permission-preview.test.ts`、`catalog-search-keywords.test.ts`、`catalog-portal-audience-filter.test.ts`、`AiFallbackPanel.test.tsx`；Playwright `e2e/desktop-metalcraft-ux.spec.ts`（含 signed-in external tab 無內部 API、訪客 fallback `pack=metalcraft-studio` + `q=orders`、blocked 明細一致、zh-TW 標題、無橫向溢出 smoke）。

---

## 5. Quality Gates & Verification Commands

以下指令於 **Node 24.22.1**（`.nvmrc`）環境執行通過（本 PR 驗證 run）。

| 指令                                                              | 用途                                                                              | 本 run 結果                                                                      |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `pnpm run build:contracts && pnpm run build:agent-core`           | 產生 `packages/*/dist`（typecheck/lint 前置）                                     | 成功                                                                             |
| `pnpm run pr-gate`                                                | build + test + lint:ci（push 前單一入口）                                         | 成功                                                                             |
| `pnpm run test`                                                   | Vitest 單元/路由 + governance-domain + agent-core + agent-runtime                 | **387** app + **24** governance-domain + **59** agent-core + **3** agent-runtime |
| `pnpm run lint:ci`                                                | filenames、handlers、openapi、eslint strict、typecheck                            | 成功                                                                             |
| `pnpm run eval:offline`                                           | `labs/eval-runner` golden                                                         | **15/15** passed（`reports/eval-2026-12-18.json`）                               |
| `pnpm exec playwright test e2e/api-tracing.spec.ts`               | API tracing E2E                                                                   | **2/2** passed                                                                   |
| `pnpm run repro:search-timeout`                                   | Catalog search 逾時 harness → `content/case-studies/search-timeout-incident.json` | 實測 before/after（約 11s）                                                      |
| `pnpm exec playwright test e2e/case-study-search-timeout.spec.ts` | 案例頁 + footer 連結                                                              | **1/1** passed                                                                   |
| `pnpm exec vitest run scripts/desktop-allowlist.test.ts`          | Electron allowlist                                                                | **1/1** passed                                                                   |

其他常用指令（見 `package.json`）：`pnpm run test:e2e`、`pnpm run test:policies`、`pnpm run smoke:workers`、`pnpm run debug:chat-stages`；桌面建置 `pnpm --filter @ai-search-portal/desktop run pack:win`（Windows）。

---

## 6. API Surface 快速索引

- 路徑常數：`app/shared/api/paths.ts`
- Handler 對照：`specs/api/handler-mapping.md`
- LIVE 表面 SSOT：`specs/api/live-surface.yaml`
- OpenAPI（漸進同步）：`specs/openapi/openapi.yaml`

**新增於本規格對應實作**：`/api/health` — public diagnostics + `X-Request-Id` echo。

---

## 7. 相關文件

- `docs/architecture/system-overview.md`、`docs/architecture/repo-layers.md`
- `docs/conventions/data-test-driven.md`、`docs/conventions/error-handling.md`
- `docs/case-studies/ai-search-timeout.md`（chat SSE）
- `/case-study/search-timeout`（catalog search 跨層 trace + harness artifact）
- `AGENTS.md`、`AGENT_CAPABILITIES.md`
