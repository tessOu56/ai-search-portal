# SEO + AEO standard (2026)

**類型**：spec | **權重**：1

This is the **implementation spec** for search-engine optimization (SEO) and answer-engine optimization (AEO) on AI Search Portal. It is stack-specific: React Router 7 Framework Mode, SSR on Cloudflare Workers, production origin from `config/deployment-urls.mjs`.

Do not treat Lighthouse SEO scores, `llms.txt` presence, or valid JSON-LD as ranking or citation guarantees. This spec exists so crawlers (Google, Bing, LinkedIn Post Inspector, ChatGPT search, Perplexity, Claude search) receive **complete, factual, JavaScript-free** document metadata.

---

## 1. Non-negotiables

| Rule                    | Detail                                                                                                                                                                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SSR only                | `<title>`, description, canonical, Open Graph, Twitter Card, and JSON-LD **must** be in the first HTML response. Crawlers must not need JS.                                                                                         |
| One origin              | All absolute URLs come from `getSiteOrigin()` / `getOrigin()` / `absoluteUrl()` in `app/shared/siteorigin.ts` + `app/shared/seo.ts`. **Zero** origin string literals in routes or components.                                       |
| Production fallback     | `AI_SEARCH_BASE_URL` → `PUBLIC_AI_SEARCH_BASE_URL` → `https://ai.tess-portfolio.workers.dev` (defined once in `config/deployment-urls.mjs`).                                                                                        |
| Canonical is path-only  | `canonical` / `og:url` never include `?q=` or other query strings. Faceted URLs are `noindex, follow`.                                                                                                                              |
| Factual structured data | `WebSite`, `WebApplication`/`SoftwareApplication`, `WebPage`, `BreadcrumbList`, `Article`, `Dataset`, `FAQPage` only when the page shows that content. **No** fake `aggregateRating`, reviews, install counts, or invented metrics. |
| Auth / embed            | `/login`, `/embed/*`, `/my-apis`, `/access-requests/*` are `noindex, nofollow`.                                                                                                                                                     |
| OG image                | `public/og-image.png` is **1200×630 PNG**, served at `/og-image.png` with `Content-Type: image/png`.                                                                                                                                |

---

## 2. Site origin (typed)

```ts
import { getSiteOrigin, absoluteUrl } from "~/shared/siteorigin";
import { getOrigin, getCanonicalUrl, getDefaultOgImageUrl } from "~/shared/seo";
```

| Helper                            | Returns                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `getSiteOrigin()`                 | Configured origin, never `request.url` / `Host`                                    |
| `absoluteUrl("/path")`            | `https://ai.tess-portfolio.workers.dev/path` (or env override)                     |
| `getOrigin(request?)`             | Same as `getSiteOrigin()`; `request` is ignored (kept for call-site compatibility) |
| `getCanonicalUrl(request, path?)` | Origin + pathname (override optional)                                              |
| `getDefaultOgImageUrl()`          | `{origin}/og-image.png`                                                            |

Preview, localhost, and Worker `Host` headers must **not** leak into `og:url` / `og:image`. LinkedIn Featured and other inspectors fetch the absolute production image URL.

---

## 3. Document meta (every indexable HTML route)

Use `seoMetaFromLoader(data)` from the route `meta` export. Loaders return `title`, `description`, `canonical`, `locale`, and `structuredData`.

Required tags in the SSR `<head>`:

| Tag                         | Example                                                                                                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<title>`                   | `AI Search Portal`                                                                                                                                                                      |
| `<meta name="description">` | Product sentence, unique per template                                                                                                                                                   |
| `<link rel="canonical">`    | Absolute path-only URL                                                                                                                                                                  |
| Open Graph                  | `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:locale`, `og:image`, `og:image:secure_url`, `og:image:type`, `og:image:width`, `og:image:height`, `og:image:alt` |
| Twitter Card                | `twitter:card=summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`                                                                        |
| JSON-LD                     | `<script type="application/ld+json">` — one object per script                                                                                                                           |

`og:image` is always the absolute PNG URL. `og:image:width` / `height` are `1200` / `630`. `og:image:type` is `image/png`.

Home and About also emit `hreflang` (`zh-TW`, `en`, `x-default`) and `og:locale:alternate`.

---

## 4. Open Graph image

| Property | Value                                                                         |
| -------- | ----------------------------------------------------------------------------- |
| File     | `public/og-image.png`                                                         |
| URL      | `{origin}/og-image.png`                                                       |
| Size     | 1200×630, 8-bit RGB PNG                                                       |
| Source   | `scripts/generate-og-image.py` (Pillow; not a runtime dependency)             |
| Brand    | Wakakusa: background `#3A2A18`, accent `#FFDA76`, green `#6B9E4E`             |
| Copy     | Product name + wrapped English tagline. No truncated line. No URL hardcoding. |

Regenerate after copy/brand changes:

```bash
python3 -m pip install --user pillow
python3 scripts/generate-og-image.py
```

LinkedIn Post Inspector, Slack, and Twitter fetch this URL **without executing JS**. Edge guard must not 429 this path (`isEdgeExemptPath("/og-image.png")`).

---

## 5. JSON-LD (AEO)

Emitted server-side. Validate with [Google Rich Results Test](https://search.google.com/test/rich-results) after deploy. Passing syntax ≠ eligibility.

| Type                                     | Where                     | Required fields we emit                                                                                                                       |
| ---------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `WebSite`                                | `/`, `/en`                | `name`, `description`, `url`, `image`, `author` (Person + sameAs), `potentialAction.SearchAction`, `inLanguage`                               |
| `WebApplication` + `SoftwareApplication` | `/`, `/en`                | Same identity fields, `applicationCategory=BusinessApplication`, `operatingSystem=Web`, `isAccessibleForFree=true`. **No** `offers` / ratings |
| `WebPage`                                | All public pages          | `url`, `name`, `description`, `inLanguage`                                                                                                    |
| `BreadcrumbList`                         | Nested public pages       | `itemListElement[].position/name/item` with `new URL(path, origin)` (never regex-collapse `https://`)                                         |
| `Article`                                | `/release-notes/:version` | `headline`, `datePublished`, `description`                                                                                                    |
| `Dataset` + `FAQPage`                    | `/metadata/:assetId`      | Identifier and on-page Q&A only                                                                                                               |

`author.sameAs` is Tess Ou’s public LinkedIn and GitHub. Do not add Organization markup for a fictional company.

---

## 6. robots.txt

Served at `/robots.txt` (`text/plain; charset=utf-8`) from `app/routes/robots[.]txt.ts`.

| Group           | Policy                                                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `*` (default)   | Allow `/`. Disallow faceted `/catalog-search?*`, `/metadata?*`, `/login`, `/embed/`, `/api/`. Allow `/api/site-meta`, `/og-image.png`, `/llms.txt`, `/sitemap.xml`             |
| Answer engines  | `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User`, `Google-Extended` — **same public rules** (allowed to fetch HTML)                         |
| Social preview  | `LinkedInBot`, `Twitterbot` — same public rules                                                                                                                                |
| Training / bulk | `GPTBot`, `CCBot`, `Bytespider`, `ClaudeBot`, `Amazonbot`, `anthropic-ai` — `Disallow: /` except `/llms.txt`, `/api/site-meta`, `/robots.txt`, `/sitemap.xml`, `/og-image.png` |

`Sitemap:` line uses the configured origin. Training vs search bots are **not** the same; do not blanket-block answer crawlers.

---

## 7. sitemap.xml

`/sitemap.xml` lists **canonical, indexable** URLs from `listPublicIndexPages()` (`app/shared/public-index.server.ts`).

Include: `/`, `/en`, `/about`, `/en/about`, `/catalog-search`, `/catalog-search/dictionary`, `/metadata`, public `/metadata/:id`, `/release-notes` + versions, `/developers`, `/insights`, `/vitals`, `/items`, `/dishes`, `/recipes`, `/case-study/search-timeout`.

Exclude: `/login`, `/embed/*`, `/my-apis`, `/access-requests/*`, any URL with a query string.

Marketing paths include xhtml `hreflang` alternates.

---

## 8. `/llms.txt` (AEO)

Convention: [llmstxt.org](https://llmstxt.org/). Served as `text/plain; charset=utf-8`.

Required sections:

1. H1 product name + blockquote purpose
2. Site / author / sitemap / JSON index / OG image URLs
3. **Purpose** — what the product is
4. **Capabilities** — what an assistant can expect
5. **Scope** — mocks, demo login, do-not-cite chat SSE, faceted URL policy
6. **Locales**
7. **Pages** — one bullet per public URL with title

`llms.txt` is **not** a ranking factor. It is a bounded machine brief so answer engines do not ingest chat fixtures as facts.

Companion JSON: `GET /api/site-meta`.

---

## 9. Semantic HTML

| Landmark                      | Rule                                                                                   |
| ----------------------------- | -------------------------------------------------------------------------------------- |
| `<html lang>`                 | `zh-TW` or `en` from locale                                                            |
| Skip link                     | First focusable control, `href="#main-content"`                                        |
| `<header>`                    | App chrome topbar (`WorkspaceTopbar`)                                                  |
| `<nav>`                       | Directory (`SideNav`) and Ask/Overview switcher (`SegmentedNav`)                       |
| `<main id="main-content">`    | **One** per document (in `app/root.tsx`). Nested routes must not wrap another `<main>` |
| `<h1>`                        | One primary heading per view (visible or `sr-only`)                                    |
| Breadcrumb `<nav aria-label>` | `ProductPageShell`                                                                     |

---

## 10. Route checklist

When adding a public HTML route:

1. Loader returns `title`, `description`, `canonical: getCanonicalUrl(request)`, `locale`, `structuredData` (`pageStructuredData` or home bundle).
2. `export const meta = ({ data }) => seoMetaFromLoader(data, { type })`.
3. Auth/embed routes pass `robots: "noindex, nofollow"`.
4. Faceted indexes pass `robots: "noindex, follow"` when `location.search` is non-empty.
5. Add the path to `listPublicIndexPages()` if it should appear in sitemap / llms.txt / site-meta.
6. One `<h1>`. No extra `<main>`.
7. Do not `fetch()` in the component for metadata.

---

## 11. Verification commands

Run against the **built** SSR server (Worker `pnpm run preview` or Node `pnpm run build:node && pnpm start`). Replace `ORIGIN` with `http://127.0.0.1:5173` (or the port the server prints). HTML assertions use the **configured** public origin inside tags.

```bash
ORIGIN=http://127.0.0.1:5173
PUBLIC=https://ai.tess-portfolio.workers.dev

# Document meta is in the first HTML byte stream (no JS)
curl -sS "$ORIGIN/" | grep -E '<title>|rel="canonical"|og:title|og:description|og:image|twitter:card|application/ld\+json'

# Absolute production OG image (not localhost)
curl -sS "$ORIGIN/" | grep -F "og:image" | grep -F "$PUBLIC/og-image.png"

# JSON-LD parses
curl -sS "$ORIGIN/" | python3 -c "
import sys,re,json
html=sys.stdin.read()
blocks=re.findall(r'<script type=\"application/ld\+json\">(.*?)</script>', html)
assert blocks, 'missing JSON-LD'
for b in blocks:
    json.loads(b)
    print('ok', json.loads(b).get('@type'))
"

# OG PNG
curl -sSI "$ORIGIN/og-image.png" | grep -Ei 'HTTP/|content-type|content-length'
python3 -c "
import struct,urllib.request,os
url=os.environ.get('OG', '$ORIGIN/og-image.png')
data=urllib.request.urlopen(url).read()
assert data[:8]==b'\x89PNG\r\n\x1a\n'
w,h=struct.unpack('>II', data[16:24])
assert (w,h)==(1200,630), (w,h)
print('png', w, h, 'bytes', len(data))
"

# Discovery files
curl -sSI "$ORIGIN/robots.txt" | grep -Ei 'HTTP/|content-type'
curl -sS "$ORIGIN/robots.txt" | grep -E 'OAI-SearchBot|Sitemap:|LinkedInBot|GPTBot'
curl -sSI "$ORIGIN/sitemap.xml" | grep -Ei 'HTTP/|content-type'
curl -sS "$ORIGIN/sitemap.xml" | grep -F "$PUBLIC/"
curl -sSI "$ORIGIN/llms.txt" | grep -Ei 'HTTP/|content-type'
curl -sS "$ORIGIN/llms.txt" | grep -E '^# |^## Purpose|^## Capabilities|^## Scope'
```

Project gates before PR: `pnpm run typecheck`, `pnpm run lint`, `pnpm run test`, `pnpm run build` (or `pnpm run pr-gate`).

LinkedIn: after production deploy, re-run [Post Inspector](https://www.linkedin.com/post-inspector/) on `$PUBLIC/` and confirm title, description, and 1200×630 image. Inspector cache can lag; use “Inspect” after purge.

---

## 12. What this spec does not claim

- Rankings, snippet text, or AI citations
- That `llms.txt` is read by every vendor (it is optional / experimental)
- That blocking `GPTBot` (training) equals blocking `OAI-SearchBot` (search)
- That a Lighthouse SEO score predicts Search Console outcomes

---

## Related

- Implementation: `app/shared/seo.ts`, `app/shared/siteorigin.ts`, `app/shared/site-brand.ts`, `app/shared/public-index.server.ts`
- Routes: `app/routes/robots[.]txt.ts`, `sitemap[.]xml.ts`, `llms[.]txt.ts`, `api.site-meta.ts`
- Edge: `workers/edge-guard.ts` (exempt discovery + OG image; do not 429 LinkedInBot on `/`)
- Product overview: [product/overview.md](product/overview.md)
- Skill reference: `.cursor/skills/seo/SKILL.md`
