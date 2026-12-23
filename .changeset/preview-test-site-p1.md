---
"ai-search-portal": patch
---

Split deploys so `features/*` land on Vercel Preview, `preview` updates the stable Vercel test URL, and `main` deploys only Cloudflare Workers. The Vercel test site offers the three demo roles without secrets, exact restricted-asset search (`POST /api/v2/customers/export`, `fact_orders`) keeps the asset off the guest result list and does not rank unrelated GET APIs, the home tour customer_profile step and catalog return intent are restored, logged-out review shows only built-in seed samples (never D1 or journal rows) and signed-in non-reviewers do not see the live queue or export, and English catalog rows use English Plinth copy. Footer shows the Git SHA from `VERCEL_GIT_COMMIT_SHA` or Cloudflare `COMMIT_SHA`.
