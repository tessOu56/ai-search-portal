# AI Search Portal

Reference product for **trusted AI data discovery**: accelerate search and access requests with an always-available manual path and an auditable human-in-the-loop flow.

**Live demo:** [https://ai.tess-portfolio.workers.dev](https://ai.tess-portfolio.workers.dev)

## What this proves

1. **Dual-path** — Every AI flow has a matching manual UI. If streaming fails, `AiFallbackPanel` keeps the user query and hands off to catalog search (`?q=`).
2. **HITL governance** — Access requests: policy evaluation → human review → state machine (`approved` / `pending_approval` / `denied`) with audit flags. Covered by Playwright (`e2e/access-request.spec.ts`, required on PRs).
3. **Honest AI labels** — Replies include confidence and sources; default mode uses **offline fixtures** (optional live LLM only when a server-side key is set).

**Non-goals:** Not a full enterprise catalog SaaS (no connectors, multi-tenant billing, or compliance certifications). Domain knowledge lives in swappable context packs.

## Evidence

| Proof                  | Detail                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| Governance E2E         | 4 tests, PR-required, offline-capable                                                           |
| 10k-row virtualization | **10000 → 23 DOM nodes (−99.8%)** — [perf note](docs/perf/catalog-dictionary-virtualization.md) |
| Contracts              | OpenAPI codegen + Spectral + drift check + zod v4 in CI                                         |
| Offline AI eval        | `eval:offline` in CI (lab-eval-runner)                                                          |

UI tokens come from [explore-design-sdk](https://github.com/tessOu56/explore-design-sdk); this app does not own a separate design-token package.

## Try the main journey (local or live)

1. Catalog: `/catalog-search`
2. Request access: `/metadata/tbl-customer-profile?purpose=marketing&role=analyst`
3. Review (demo role, **not** real auth): `/access-requests/review?sessionRole=owner`
4. Track: `/my-apis?sessionRole=requester`

Also: `/` (golden chat with offline fixture), `/catalog-search/dictionary` (virtualized list).

### Deep links and embed (Metalcraft integrations)

Stable catalog entry points for Plinth storefront and nx event surfaces:

| Surface               | URL                                                           |
| --------------------- | ------------------------------------------------------------- |
| Search (zh-TW)        | `/search?q={query}&scope=public`                              |
| Search (en)           | `/en/search?q={query}&scope=public`                           |
| Catalog (full chrome) | `/catalog-search?q={query}&pack=metalcraft-studio`            |
| iframe-safe embed     | `/embed/search?q={query}&scope=public&pack=metalcraft-studio` |

`scope=public` limits results to **public** classification tier (anonymous-safe). Omitting `q` on embed or `scope=public` with `pack=metalcraft-studio` lists the mirrored Plinth shop catalog. Storefront product URLs use `config/plinth-storefront.mjs` (`STOREFRONT_BASE`). Sign in via demo login or API session cookie to widen scope to internal / PII / confidential metadata.

## Stack

- React Router 7 Framework Mode + React 19 + TypeScript 6 + Vite 8
- Tailwind CSS
- Deploy: **Cloudflare Workers** (primary) or Docker (`build:node` + `react-router-serve`)

## Quickstart

```bash
corepack enable   # pnpm from packageManager field
pnpm install
cp .env.example .env   # optional; leave empty for offline fixtures
pnpm run dev
```

Copy [`.env.example`](.env.example) to `.env` (or `.env.local`) and fill only what you need. Optional live LLM is **server-side only** (`OPENAI_API_KEY` + `AGENT_LLM_MODE=openai`); omit both to stay on offline fixtures. Never commit `.env` or secret values — see [SECURITY.md](SECURITY.md). Host deploy keys belong in **Vercel / GitHub Actions secrets**, not in git.

Optional observability (all no-op when unset):

| Variable                                                       | Where                | Purpose                                                                    |
| -------------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------- |
| `SENTRY_DSN`                                                   | server               | Error + performance traces                                                 |
| `VITE_SENTRY_DSN`                                              | browser (public DSN) | Same project; designed to be public                                        |
| `SENTRY_TRACES_SAMPLE_RATE` / `VITE_SENTRY_TRACES_SAMPLE_RATE` | server / browser     | Default `0.1` when a DSN is set                                            |
| `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`            | build only           | Hidden source maps upload; omit locally                                    |
| `VITE_ANALYTICS_ENABLED=1`                                     | browser              | Product events (`search_submitted`, `answer_rendered`, `citation_clicked`) |
| `VITE_ANALYTICS_ENDPOINT`                                      | browser              | Event POST URL (default `http://localhost:19000`)                          |

Quality: `pnpm run lint` · `pnpm run typecheck` · `pnpm run test` · CI runs `lint:strict` + typecheck + knip + E2E.

## Architecture (short)

- `app/features/*` — feature modules
- `app/shared` — cross-feature helpers
- `app/services` — application services
- `app/routes` — Remix routes
- `packages/agent-core` — mock-first agent path

More: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), [CONTRIBUTING.md](CONTRIBUTING.md), [docs/PUBLIC-NARRATIVE.md](docs/PUBLIC-NARRATIVE.md).

## Deploy notes

### Cloudflare Workers (recommended)

**Production URL:** `https://ai.tess-portfolio.workers.dev` (Worker name `ai` in [`wrangler.jsonc`](wrangler.jsonc)).

Prerequisites: [Wrangler](https://developers.cloudflare.com/workers/wrangler/) logged in (`wrangler login`) or `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` in CI.

```bash
pnpm run build          # Workers SSR bundle via @cloudflare/vite-plugin
pnpm run preview        # wrangler dev (local Workers runtime)
pnpm run deploy         # wrangler deploy
pnpm run smoke:workers  # after preview, optional HTTP smoke
```

**Worker vars** (non-secret; `AGENT_RAG_MODE=local` is set in `wrangler.jsonc` so chat uses bundled context-pack RAG on Workers):

| Var                  | Purpose                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `AGENT_RAG_MODE`     | `local` — in-memory RAG over bundled `content/context-packs` (default in wrangler)                                                 |
| `CONTEXT_PACK`       | Optional default pack id (e.g. `enterprise-mau`)                                                                                   |
| `DEMO_LOGIN_ENABLED` | `true` on the test Worker (`wrangler.jsonc`) so `/login` can mint a session cookie without exposing tokens. Default off elsewhere. |

**Required secrets** (set once per environment): `wrangler secret put <NAME>`

| Secret                | Purpose                        |
| --------------------- | ------------------------------ |
| `ADMIN_API_TOKEN`     | Demo admin API / session token |
| `REVIEWER_API_TOKEN`  | Reviewer role token            |
| `REQUESTER_API_TOKEN` | Requester role token           |
| `SESSION_SECRET`      | Cookie/session signing         |

Optional secrets: `OPENAI_API_KEY`, `SENTRY_DSN`.

GitHub Actions: workflow [`.github/workflows/deploy-cloudflare.yml`](.github/workflows/deploy-cloudflare.yml) deploys `main` to `https://ai.tess-portfolio.workers.dev` on push, and on `workflow_dispatch` only when the selected ref is `main`. It uses `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. `features/*` uses a Vercel Preview URL; `preview` updates the stable Vercel test site. Pushing `main` does not update Vercel. See [docs/runbooks/deployment.md](docs/runbooks/deployment.md).

### Docker (Node)

`pnpm run build:node` then `react-router-serve ./build/server/index.js` (see `Dockerfile`).

Work happens on `features/*` (Vercel Preview), then merges to `preview` (Vercel Production alias `https://ai-search-portal.vercel.app`, the stable test site). Only after external testing does `preview` merge to `main`, which deploys Cloudflare Workers and must not update Vercel. See [docs/runbooks/deployment.md](docs/runbooks/deployment.md).

## License

See [LICENSE](LICENSE). Security reports: [SECURITY.md](SECURITY.md).
