# 部署（features → preview → main）

**類型**：runbook | **權重**：2

Git 流程：`features/*` 開發與內部測試 → 合進 `preview` 做外部測試 → 外部測試通過後合進 `main`。每個階段到外部測試為止都部署在 Vercel；`main` 只更新 Cloudflare Workers 正式站，**不會**更新 Vercel。

| 角色                   | 分支         | 平台環境              | 網址                                                                           | 怎麼更新                                                          |
| ---------------------- | ------------ | --------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 內部測試               | `features/*` | Vercel **Preview**    | `*.vercel.app` 預覽 URL                                                        | 推分支後由 Vercel Git 連線產生 Preview                            |
| 外部測試（穩定測試站） | `preview`    | Vercel **Production** | [https://ai-search-portal.vercel.app](https://ai-search-portal.vercel.app)     | 推 `preview`（Git Production + CI 後 `deploy-vercel.yml --prod`） |
| 正式                   | `main`       | Cloudflare Workers    | [https://ai.tess-portfolio.workers.dev](https://ai.tess-portfolio.workers.dev) | push `main` 後由 **Deploy Cloudflare Workers** 部署               |

[README](../../README.md) 的 Live demo / Production URL 就是 Cloudflare 網址。`https://ai-search-portal.vercel.app` 是 Vercel 專案的 **Production** alias，來源應是 git 分支 `preview`，不是產品正式站。

`vercel.json` `git.deploymentEnabled`：`preview: true`、`main: false`、`gh-pages: false`。未列出的分支（含 `features/*`）預設仍會部署為 Vercel Preview。

文件站走 **GitHub Pages**（見 [github-pages-docs](github-pages-docs.md)），與 App 分離。

## 分支規則

- 開發在 `features/<short-name>`。該分支的 PR **base 是 `preview`**，不合進 `main`。
- `features/*` 只產生 Vercel Preview（內部測試 URL）。不部署 Cloudflare，也不更新穩定測試 alias。
- 內部測試通過後合進 `preview`。`preview` 更新 Vercel Production 環境（穩定測試 URL），供外部測試。
- 外部測試通過後才把 `preview` 合進 `main`。`main` 只部署 Cloudflare 正式站，**不得**更新 Vercel。
- 檢驗要實際打開對應 Vercel URL 並看到 App；smoke 因登入牆全部 SKIP 不算通過。
- `workflow_dispatch` 若要把 Vercel 部署標成 production（穩定測試 alias），`target_ref` 必須是 `preview`。Cloudflare 的手動部署只接受 `main`。

## Workflow 一覽

| Workflow                  | 檔案                                      | 觸發                                                                           | 用途                                                                    |
| ------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| CI                        | `.github/workflows/ci.yml`                | PR（含 base `preview`）、push `main` / `preview` / `features/**` / `cursor/**` | 品質閘門（build / test / lint / typecheck）                             |
| Release                   | `.github/workflows/release.yml`           | `workflow_dispatch`                                                            | 建立 tag + GitHub Release（可 prerelease）                              |
| Deploy Cloudflare Workers | `.github/workflows/deploy-cloudflare.yml` | push `main`；`workflow_dispatch` 僅限 `main`                                   | 正式站部署到 Cloudflare Workers，並嚴格 smoke 正式網址                  |
| Deploy to Vercel          | `.github/workflows/deploy-vercel.yml`     | `preview` CI 成功後的 `workflow_run`；`workflow_dispatch`                      | 從 `preview` 更新 Vercel Production alias（穩定測試 URL）               |
| Vercel smoke              | `.github/workflows/vercel-smoke.yml`      | `deployment_status`、每日、手動                                                | Preview 必須實際看到 App；全部 SKIP 則失敗。Cloudflare 正式網址嚴格檢查 |
| deploy-docs               | `.github/workflows/deploy-docs.yml`       | push **`docs/**`**（或本 workflow）；`workflow_dispatch`                       | VitePress → `gh-pages`（與 Vercel／`package.json` 無關）                |

> **獨立通道**：App 正式站在 Cloudflare，測試在 Vercel（`features/*` Preview + `preview` Production alias），文件走 Pages。改 `package.json`／lockfile **不會**再觸發 `deploy-docs`。依賴變更若需重建文件站：Actions → deploy-docs → Run workflow。

Shared CI（含 `deps-track-guard`）只看 PR 到 `main` / `develop`。對 `preview` 的 PR 不會跑 guard。之後把 `preview` 合進 `main` 時，Storybook 等 `package.json` 版本 bump 必須走 guard 允許的 `renovate/*` 或 `chore/deps-*` 分支，不可把功能分支改名繞過。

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

- `preview` — 手動 Vercel Preview 部署
- `production` — `deploy-vercel.yml` 從 `preview` 更新穩定測試 alias（`--prod`）。這不是 Cloudflare 正式站。

## 建議 Vercel 專案設定（dashboard，本 repo 不改）

Repo 只改 `vercel.json` 與 workflow。下列必須在 Vercel dashboard 手動改，否則 `main` 仍可能更新穩定測試 URL：

1. **Settings → Git → Production Branch**：從 `main` 改成 **`preview`**。之後穩定測試 URL 仍是 **Vercel Production** 環境（不是 Preview），只是來源分支改為 `preview`。
2. 確認 Git 連線仍會為未列出的分支（`features/*`）建立 **Preview** 部署。`vercel.json` 已把 `main` 設成 `deploymentEnabled: false`，推 `main` 不應再觸發 Vercel。
3. **Environment Variables**：`DEMO_LOGIN_ENABLED=true` 要同時套在 Vercel **Production**（穩定測試站）與 **Preview**（`features/*`）。不要在 Vercel 設 `ADMIN_API_TOKEN` / `SESSION_SECRET` / 角色權杖——測試站用內建示範身分（`VERCEL=1` + flag，無真實 token）。Cloudflare 正式站另設真實 secrets。
4. **Framework Preset must be React Router** (Settings → General → Framework Settings). Remix leftover after the RR7 migration ships only `public/` and every SSR route is platform `NOT_FOUND` (`x-vercel-error: NOT_FOUND`). `vercel.json` already sets `"framework": "react-router"`; the dashboard value still wins for Git deploys.
5. **Node.js Version must be 24.x** (same page). The repo `engines` / `check:node` require `>=24.22.1 <25`.
6. Preview smoke against SSO-protected `*.vercel.app` URLs needs **Protection Bypass for Automation** copied to GitHub secret `VERCEL_AUTOMATION_BYPASS_SECRET`.
7. **Automatically expose System Environment Variables** must stay **on** (Settings → Environment Variables). Git deployments do not run `deploy-vercel.yml`, so the footer SHA comes from **`VERCEL_GIT_COMMIT_SHA`** at build (and runtime fallback). Cloudflare Workers still bake `COMMIT_SHA: ${{ github.sha }}` from `deploy-cloudflare.yml`.

## 發版流程（版控）

1. 開發於 `features/*`。內部在該分支的 Vercel Preview 驗收，通過後合進 `preview`。外部在穩定測試 URL 驗收通過後，才把 `preview` 合進 `main`。
2. 需對外版本時，手動執行 **Release workflow**：
   - `version`: `vX.Y.Z`（或 `X.Y.Z`）
   - `target_ref`: 預設 `main`（也可指定 SHA）
   - `prerelease`: true/false
3. workflow 會建立 tag 並產生 GitHub Release（含 auto notes）。

## 部署流程

1. **內部測試**：推 `features/*`。Vercel 產生 Preview。在該 URL 驗 `/login`、`/catalog-search` 等。Preview 有 Vercel 登入牆時要登入或使用可開啟的連結。
2. **外部測試**：合進 `preview`。更新 [https://ai-search-portal.vercel.app](https://ai-search-portal.vercel.app)（Vercel Production 環境）。`DEMO_LOGIN_ENABLED` 且沒有角色權杖時，用內建示範身分開放申請人、審核人、管理員；判斷訊號是 **`VERCEL=1`**（Vercel 在 Preview 與 Production 都會注入），不是 `VERCEL_ENV === "preview"`。Cloudflare 正式站沒有 `VERCEL=1`，不會走這條後備。
3. **更新 main**：外部測試通過後，才把 `preview` 合進 `main`。未檢驗或 smoke 全部 SKIP 時，不更新 `main`。
4. **正式**：`main` 更新後，**Deploy Cloudflare Workers** 部署 [https://ai.tess-portfolio.workers.dev](https://ai.tess-portfolio.workers.dev)，再嚴格 smoke `/`、`/catalog-search`、`/metadata`、`/vitals`。推 `main` **不得**更新 Vercel。
5. 手動 **Deploy to Vercel**：
   - `environment`: `preview` 可指定 `features/*` 分支
   - `production` 的 `target_ref` 必須是 `preview`（穩定測試 alias）
6. Vercel workflow 會先執行：
   - `pnpm install --frozen-lockfile`
   - `pnpm run lint:openapi`
   - `pnpm run verify:openapi-codegen`
   - `vercel build`（Linux；`react-router.config.ts` 在 `process.env.VERCEL` 時啟用 `vercelPreset`）
   - `pnpm run check:vercel-output`（必須有 SSR function，否則 `/` 會平台 404）
7. 通過後 `vercel deploy --prebuilt`（`preview` 分支加 `--prod`），然後 smoke 該次部署 URL。Job Summary 顯示 deploy URL。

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
