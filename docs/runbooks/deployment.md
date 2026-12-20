# 部署（preview 測試，main 上正式）

**類型**：runbook | **權重**：2

測試與正式用分支區隔，不用同一個公開網址兼兩種角色。

| 角色 | 分支          | 網址                                                                           | 怎麼更新                                            |
| ---- | ------------- | ------------------------------------------------------------------------------ | --------------------------------------------------- |
| 測試 | 功能分支 / PR | Vercel **preview** URL                                                         | 推分支後由 Vercel Git 連線產生預覽                  |
| 正式 | `main`        | [https://ai.tess-portfolio.workers.dev](https://ai.tess-portfolio.workers.dev) | push `main` 後由 **Deploy Cloudflare Workers** 部署 |

[README](../../README.md) 的 Live demo / Production URL 就是這個 Cloudflare 網址。

`https://ai-search-portal.vercel.app` 是 Vercel 專案的 production alias，只跟 `main`。它不是產品正式站，也不能拿來驗未合併的測試修正。未合併的變更只出現在該分支的 preview。

文件站走 **GitHub Pages**（見 [github-pages-docs](github-pages-docs.md)），與 App 分離。

## 分支規則

- 所有變動先部署到該分支的 preview。功能分支、`cursor/**`、PR 都不部署 Cloudflare，也不更新 Vercel production alias，也不直接改 `main`。
- preview 檢驗通過後，才從該 preview 對應的變更更新 `main`。檢驗要實際打開 preview 並看到 App；smoke 因登入牆全部 SKIP 不算通過。
- 正式只從 `main` 部署。`main` 更新後才部署 Cloudflare 正式站。
- `workflow_dispatch` 若要把 Vercel 部署標成 production，`target_ref` 必須是 `main`。Cloudflare 的手動部署也只接受 `main`。

## Workflow 一覽

| Workflow                  | 檔案                                      | 觸發                                                                  | 用途                                                                    |
| ------------------------- | ----------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| CI                        | `.github/workflows/ci.yml`                | PR、push `main` 或 `cursor/**`                                        | 品質閘門（build / test / lint / typecheck）                             |
| Release                   | `.github/workflows/release.yml`           | `workflow_dispatch`                                                   | 建立 tag + GitHub Release（可 prerelease）                              |
| Deploy Cloudflare Workers | `.github/workflows/deploy-cloudflare.yml` | push `main`；`workflow_dispatch` 僅限 `main`                          | 正式站部署到 Cloudflare Workers，並嚴格 smoke 正式網址                  |
| Deploy to Vercel          | `.github/workflows/deploy-vercel.yml`     | `workflow_dispatch`；`main` CI 成功後的 `workflow_run` 目前會 skipped | Vercel preview，或僅從 `main` 更新 Vercel alias                         |
| Vercel smoke              | `.github/workflows/vercel-smoke.yml`      | `deployment_status`、每日、手動                                       | preview 必須實際看到 App；全部 SKIP 則失敗。正式網址嚴格檢查 Cloudflare |
| deploy-docs               | `.github/workflows/deploy-docs.yml`       | push **`docs/**`**（或本 workflow）；`workflow_dispatch`              | VitePress → `gh-pages`（與 Vercel／`package.json` 無關）                |

> **獨立通道**：App 正式站在 Cloudflare，測試在 Vercel preview，文件走 Pages。改 `package.json`／lockfile **不會**再觸發 `deploy-docs`。依賴變更若需重建文件站：Actions → deploy-docs → Run workflow。

## 冷啟動／LCP（App）

- Document shell **不** `await ensureSeeded()`——氛圍底＋品牌可先畫；seed 留在需要 mock 資料的路由。
- 首頁 LCP 候選：`/marketing/home-atmosphere.*`（prefer webp／svg，目標 **≤ ~200KB**）；`root` links 有 preload。
- Web Vitals 仍走既有 reporter；本輪不開 PostHog P75 真面板。

## 必要 GitHub Secrets

Cloudflare 正式部署：

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Vercel preview / alias：

- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_PROJECT_ID`

建議在 GitHub 建立兩個 Environment：

- `preview`
- `production`

並把同名 secrets 設在對應 environment。`production` 只用於 `main`。

## 建議 Vercel 專案設定

- **Framework Preset must be React Router** (Settings → General → Framework Settings). Remix leftover after the RR7 migration ships only `public/` and every SSR route is platform `NOT_FOUND` (`x-vercel-error: NOT_FOUND`). `vercel.json` already sets `"framework": "react-router"`; the dashboard value still wins for Git deploys.
- **Node.js Version must be 24.x** (same page). The repo `engines` / `check:node` require `>=24.22.1 <25`. The Vercel project is already on Node 24.x.
- 保留 Vercel 與 GitHub 連線，讓功能分支自動產生 preview。`vercel.json` 只讓 `main` 更新 Vercel production alias。
- Preview smoke against SSO-protected `*.vercel.app` URLs needs **Protection Bypass for Automation** copied to GitHub secret `VERCEL_AUTOMATION_BYPASS_SECRET`. Without that secret, smoke tries `VERCEL_TOKEN` + `VERCEL_ORG_ID` to mint a shareable link. If SSO still blocks every route, the preview was not inspected and the smoke fails. Platform `NOT_FOUND` and non-portal 200 still fail.

## 發版流程（版控）

1. 開發於功能分支。所有變動先上該分支的 preview。preview 檢驗通過後，才從該 preview 更新 `main`。
2. 需對外版本時，手動執行 **Release workflow**：
   - `version`: `vX.Y.Z`（或 `X.Y.Z`）
   - `target_ref`: 預設 `main`（也可指定 SHA）
   - `prerelease`: true/false
3. workflow 會建立 tag 並產生 GitHub Release（含 auto notes）。

## 部署流程

1. **測試**：推功能分支。Vercel 產生 preview。所有變動都在這個 preview 上驗收，包括 `/login`、`/catalog-search` 等路由。preview 有 Vercel 登入牆，檢驗時要登入或使用可開啟該 preview 的連結，並實際看到 App。preview 若已設 `DEMO_LOGIN_ENABLED` 但沒有角色權杖，會用內建示範身分開放申請人、審核人、管理員進入；Cloudflare 正式站與 Vercel production alias 不會走這條後備。
2. **更新 main**：preview 檢驗通過後，才把該 preview 對應的變更合進 `main`。未檢驗或 smoke 全部 SKIP 時，不更新 `main`。
3. **正式**：`main` 更新後，**Deploy Cloudflare Workers** 部署 [https://ai.tess-portfolio.workers.dev](https://ai.tess-portfolio.workers.dev)，再嚴格 smoke `/`、`/catalog-search`、`/metadata`、`/vitals`。
4. Vercel production alias `ai-search-portal.vercel.app` 只在部署來源是 `main` 時更新。不要把功能分支部署到這個 alias。
5. 手動 **Deploy to Vercel**：
   - `environment`: `preview` 可指定分支；`production` 的 `target_ref` 必須是 `main`
6. Vercel workflow 會先執行：
   - `pnpm install --frozen-lockfile`
   - `pnpm run lint:openapi`
   - `pnpm run verify:openapi-codegen`
   - `vercel build`（Linux；`react-router.config.ts` 在 `process.env.VERCEL` 時啟用 `vercelPreset`）
   - `pnpm run check:vercel-output`（必須有 SSR function，否則 `/` 會平台 404）
7. 通過後 `vercel deploy --prebuilt`，然後 smoke 該次部署 URL。Job Summary 顯示 deploy URL。

### 本機注意（Windows）

- **不要**在本機跑 `vercel build --prebuilt`（Remix 動態路由 symlink 含 `:`，Windows 會失敗）。
- Cloudflare 正式部署走 GitHub Actions 的 `wrangler deploy`，或本機已登入的 `pnpm run deploy`。

## 版本與 Changelog（Changesets）

- 使用 **@changesets/cli** 管理版本與 CHANGELOG。
- 對外可見變更請在 PR 內執行 `pnpm run changeset`。
- 手動 release 前可先在本地跑 `changeset version` 並提交（視團隊流程），或用 GitHub Release notes 做階段性發布記錄。

## 相關

- [local-dev](local-dev.md)：分支、PR、CI 與保護策略
- [CONTRIBUTING.md](../../CONTRIBUTING.md)：Quality checks
- [README](../../README.md)：Live demo / Production URL
