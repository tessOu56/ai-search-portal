# Demo guide — Journey C (governance)

Public showcase of the offline HITL access-request path. No employer / resume framing.

**Live:** [https://ai.tess-portfolio.workers.dev](https://ai.tess-portfolio.workers.dev)

正式站從 `main` 部署。所有變動先上該分支的 Vercel preview；preview 檢驗通過後，才更新 `main` 並部署 Cloudflare。

## Local

```bash
pnpm install
pnpm run dev
```

## Journey C — click-through (mock-first)

| #   | Step        | URL / action                                                    | Show                                                                            |
| --- | ----------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1   | Catalog     | `/catalog-search?type=API`                                      | Filter + pagination                                                             |
| 2   | Detail      | `/metadata/tbl-customer-profile?purpose=marketing&role=analyst` | Policy `need_approval`                                                          |
| 3   | Apply       | Request access → HITL confirm                                   | Status → `pending_approval`; E2E in `e2e/access-request.spec.ts`                |
| 4   | Review      | `/access-requests/review?sessionRole=owner`                     | Approve / deny (demo role switcher, **not** auth)                               |
| 5   | My requests | `/my-apis?sessionRole=requester`                                | Requester tracking; **approved** cards show labelled mock preview + copy filter |

Optional: `/` Ask empty state shows pending count + suggested assets. Golden chat next steps are **links** to `/metadata/tbl-customer-profile?purpose=…&role=…` (not auction facets). `?aiFill=1` for Zod-validated AI form fill + HITL; `?aiFill=invalid` shows `AiFallbackPanel`.

### Twenty-second cut

1. Open detail with marketing/analyst (policy blocks).
2. Confirm HITL apply → pending.
3. Owner review → approve → My requests granted.

Also: `/` golden chat (offline fixture by default; zh-TW answers on the Chinese UI), `/catalog-search/dictionary` (virtualized list). Glossary check: `/catalog-search?q=孤品`, open the glossary card, then open a related asset from the metadata result.

## Checklist

- [ ] `/catalog-search` loads without console errors
- [ ] `pnpm run test:e2e` green (offline)
- [ ] `pnpm run lint` + `typecheck` pass

See [docs/PUBLIC-NARRATIVE.md](PUBLIC-NARRATIVE.md) for what not to add to public docs.
