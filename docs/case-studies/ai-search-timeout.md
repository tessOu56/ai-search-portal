# AI search timeout and observability case study

**Surface:** developer | **Status:** December 2026

## Problem

Catalog chat streams answers over Server-Sent Events (SSE). When retrieval or composition is slow, users need a response that is clearly **not** “no results found,” with the original query preserved on the manual catalog path. Operators also need one **request ID** per ask and **per-stage timings** to correlate UI, logs, and fixtures.

## Reproduction (local / preview)

1. **Happy path timings** — in-process agent-core (default when `AGENT_RUNTIME_URL` is unset):

   ```bash
   pnpm run build:agent-core
   cd packages/agent-core
   node --input-type=module -e "
   import { streamChatInternalEvents } from './dist/stream.js';
   for await (const p of streamChatInternalEvents({
     query: 'Find APIs and datasets related to orders',
     packId: 'enterprise-mau',
     emitMockToolStatus: false,
     includeRagSteps: false,
     executeItemsLookup: false,
     executeMetadataLookup: false,
   })) {
     if (p.event === 'internal.final') console.log(p.data);
   }"
   ```

2. **Injected slow path** — set `AGENT_CHAT_INJECT_DELAY_MS` before starting the dev server (or export it for the Playwright `webServer`):

   ```bash
   AGENT_CHAT_INJECT_DELAY_MS=8000 VITE_CHAT_STREAM_TIMEOUT_MS=3000 pnpm run test:e2e:ai-search:timeout
   ```

   The delay runs after retrieval/model work and **before** the first `meta` SSE event, so the browser hits the client timeout and shows the timeout fallback (not the no-result fixture).

## Design

| Concern              | Approach                                                                                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request correlation  | `requestId` (UUID) created in `api.chat` loader, passed into agent-core, echoed on stable `meta` + `final` SSE payloads and `console.info` (`type: "chat.request"`).                                                          |
| Stage timings        | `stageTimingsMs`: `retrieval`, `model`, `postProcessing` on `meta` (partial) and `final` (complete).                                                                                                                          |
| Outcome              | `outcome`: `answered` \| `no_result` \| `timeout` on `meta` (fixture sets `no_result` for English generic misses).                                                                                                            |
| No-result vs timeout | **No-result:** full stream, English copy, `intent=manual` on catalog links, `data-chat-outcome="no_result"`. **Timeout:** no assistant turn; `data-fallback-reason="timeout"` on `AiFallbackPanel` with `intent=ai-fallback`. |
| Degradation          | Only the chat turn fails; shell, catalog, and governance routes stay usable.                                                                                                                                                  |

## Measured results (VM run, 2026-12-15)

Offline fixture stream on Node 24.22.2 (`enterprise-mau` pack, RAG steps/tools disabled for a tight read on core stages):

| Scenario                            | Wall clock to `final` | `retrieval` ms | `model` ms | `postProcessing` ms |
| ----------------------------------- | --------------------: | -------------: | ---------: | ------------------: |
| Orders question (answered)          |                     4 |              1 |          0 |                   1 |
| Unmatched English query (no_result) |                     1 |              0 |          0 |                   0 |

With `AGENT_CHAT_INJECT_DELAY_MS=8000`, first `meta` arrived at **8002 ms** after stream start (total stream **8003 ms**), while the E2E client timeout is configured at **3000 ms** for the timeout suite — so the UI shows the timeout panel in ~3 s and never renders a false “no results” answer.

## Regression commands

- Unit + stream metadata: `pnpm --filter @ai-search-portal/agent-core test -- chat-observability`
- Playwright AI regressions: `pnpm run test:e2e:ai-search`
- Timeout degradation only: `pnpm run test:e2e:ai-search:timeout`

## Related code

- Contracts: `packages/shared-contracts/src/chat.contract.ts`
- Stream: `packages/agent-core/src/stream.ts`, `packages/agent-core/src/chat-observability.ts`
- Gateway: `app/routes/api.chat.ts`, `app/services/chat-gateway.server.ts`
- UI: `app/components/shared/chat/ChatInterface.tsx`, `AiFallbackPanel.tsx`
