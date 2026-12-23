---
"ai-search-portal": patch
---

Split deploys so `features/*` land on Vercel Preview, `preview` updates the stable Vercel test URL, and `main` deploys only Cloudflare Workers. The Vercel test site offers the three demo roles without secrets, exact restricted-asset search no longer ranks unrelated GET APIs, the home tour customer_profile step and catalog return intent are restored, logged-out review hides the live queue and export, and English catalog rows use English Plinth copy. Footer shows the build SHA and test/production surface.
