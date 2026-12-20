# 專案定位與功能一覽

**類型**：reference | **權重**：1

本文件描述 AI Search Portal 的現況規格（as-is）：專案定位、資訊系統骨架、功能一覽。

---

## 專案定位

- **階段**：現階段為 **v1** — 聚焦規劃架構與 mock 模擬。尚未接真實後端或真實登入；對外資料流以契約、程序內 fixture 與 MSW mock 為主。
- **產品名稱**：AI Search Portal（AI 搜尋入口）
- **角色**：匯聚與整理多個資訊系統的骨架／入口。新功能以模組化入口設計，不在此專案內實作完整後端。
- **使用者價值**：用 LUI 釐清意圖，給出結論與依據，並提供可執行的下一步。目錄、資料資產與存取申請是同一條查找路徑。

---

## 技術棧與架構要點

- **框架**：React Router 7 Framework Mode + React 19 + TypeScript
- **UI**：Tailwind CSS、Radix（Shadcn 風格元件）、Lucide；視覺值走 design token
- **資料層**：context pack 檔案（`content/context-packs/`）、程序內 mock、以及 `content/release-notes.json`。預設離線可運行
- **跨模組**：目錄與知識檢索在 `app/services/*` 與 `app/shared/*`；路由只協調 UI 與資料流
- **語系**：介面為 zh-TW / en。首頁離線 golden 回答跟隨目前 UI 語系

---

## 功能一覽（現況）

| 功能                       | 說明                                                                                                                                                                                                                        | 入口                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **首頁提問**               | 訪客送出前就會看到：可查目錄，AI 問答需示範登入。送出後保留原問題；登入後回到同一題。「我要做每日訂單報表」會指向每日訂單摘要，並說明時區、T+1、取消單口徑、合成範例，以及不能直接查即時筆數。離線 fixture 依 UI 語系回答。 | `/`、`/en`、`GET /api/chat`                                 |
| **目錄搜尋**               | 關鍵字、別名與中英混合問句。訪客可用「我要做每日訂單報表」找到公開彙總來源。結果名稱是詳情連結。知識區與資產分列。亂碼查詢顯示空狀態，不改推每日訂單。公開文件可看定義，不代表能呼叫 API 或讀實際資料。                     | `/catalog-search`                                           |
| **目錄字典**               | 虛擬化列表，用來示範大量列的捲動效能。                                                                                                                                                                                      | `/catalog-search/dictionary`                                |
| **資料資產**               | 搜尋資料表與 API，開啟一列可看政策、血緣與存取申請。文字查詢會先列出符合的詞彙定義與 `relatedAssetIds` 對應資產，再顯示篩選與資產結果。產業分面仍會帶出知識橋。                                                             | `/metadata`、`/metadata/:assetId`                           |
| **存取申請**               | 申請人送出、審核者核准或拒絕、申請人在我的申請查看狀態。                                                                                                                                                                    | `/metadata/:assetId`、`/access-requests/review`、`/my-apis` |
| **稽核紀錄**               | 管理角色查看申請相關稽核事件。                                                                                                                                                                                              | `/access-requests/audit`                                    |
| **示範登入**               | 申請人、審核者、管理者。這是示範角色切換，不是真實帳號系統。                                                                                                                                                                | `/login`                                                    |
| **合作夥伴 API**           | 對外目錄以 `audience=external-partners` 查看合作夥伴規格與合成範例。                                                                                                                                                        | `/catalog-search?audience=external-partners`                |
| **Items / 菜餚 / 食譜**    | 唯讀示範領域列表與詳情。                                                                                                                                                                                                    | `/items`、`/dishes`、`/recipes`                             |
| **洞察、Vitals、版本說明** | 示範觀測與版號說明。                                                                                                                                                                                                        | `/insights`、`/vitals`、`/release-notes`                    |
| **i18n**                   | 語系切換走 cookie；英文行銷路徑為 `/en`。                                                                                                                                                                                   | `POST /api/locale`                                          |
| **SEO / Sitemap**          | meta、JSON-LD、sitemap.xml、robots.txt                                                                                                                                                                                      | `app/shared/seo.ts`                                         |

預覽站若沒有 D1，存取審核與稽核會寫進已簽署的 cookie，重新整理後仍看得到同一筆示範申請。

---

## 相關 product 文件

- 現場展示路徑：[../RESUME-DEMO.md](../RESUME-DEMO.md)
- LUI 流程與 API：[lui-search](lui-search.md)
- Metalcraft 知識層：[metalcraft-knowledge](metalcraft-knowledge.md)
- 領域模型與關聯：[domain-food-recipe](domain-food-recipe.md)
- 通用 CRUD 與 Mock Item：[items-api](items-api.md)
- 版號與 release notes：[release-notes](release-notes.md)
- Mock 策略與最小維護：[mock-data](mock-data.md)
