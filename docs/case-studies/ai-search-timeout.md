# AI search timeout: cross-system debugging case study

**Surface:** developer | **Status:** December 2026

This narrative walks through a reproducible production-debugging arc on catalog chat (SSE): correlate one **request ID** from the browser through the gateway, agent-core, and optional HTTP tool calls; **measure per-stage latency** before changing behavior; ship a **minimal UX fix** with regression tests and a operator script.

## 1. Symptom

Users reported that slow AI answers sometimes looked like “no results,” or the UI went silent with no way to escalate to support. Operators could not tie a screenshot to server logs.

**Desired behavior:** timeouts stay distinct from empty retrieval, preserve the user query on the manual catalog path, and expose a **copyable request ID** plus **retry** on timeout.

## 2. Trace (one request ID end-to-end)

| Hop                  | Responsibility                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Browser              | Generates a UUID before opening SSE; passes it as `requestId` query param (`EventSource` cannot set headers).                         |
| `GET /api/chat`      | `resolveChatRequestId({ header: X-Request-Id, query })`; echoes `X-Request-Id` on the SSE response; logs `type: "chat.request"`.      |
| Agent path           | Local `streamChatInternalEvents` or remote `GET /v1/chat/stream` with the same id (header + query).                                   |
| Tools                | Optional `items.lookup` / `metadata.lookup` fetches include `X-Request-Id` for API correlation.                                       |
| SSE `meta` / `final` | `requestId`, `outcome`, `stageTimingsMs` on stable events; `type: "chat.request.complete"` in logs with `slowestStage`.               |
| UI                   | Answered path keeps request id in a screen-reader hook for tests; **timeout / error** shows `ChatRequestIdCopy` and **Try AI again**. |

## 3. Measure before deciding

Stages (server, milliseconds):

- **retrieval** — local RAG / bundled corpus (inject via `AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS` to simulate slow SQL/index).
- **model** — optional live LLM compose (fixture path is near-zero).
- **postProcessing** — tool fan-out, tokenization, final payload.

Client-perceived: time to first `meta`, time to `final` (see script below).

### Reproduction commands

**Stage breakdown script** (after `pnpm run build:agent-core`):

```bash
pnpm run debug:chat-stages
AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS=6000 pnpm run debug:chat-stages -- --scenario retrieval
AGENT_CHAT_INJECT_DELAY_MS=8000 pnpm run debug:chat-stages -- --scenario external
```

The script prints JSON with `stageTimingsMs`, `slowestStage`, and a one-line diagnosis (retrieval vs model vs post-processing).

**Timeout UI drill** (injected slow downstream vs short client timeout):

```bash
AGENT_CHAT_INJECT_DELAY_MS=8000 VITE_CHAT_STREAM_TIMEOUT_MS=3000 pnpm run test:e2e:ai-search:timeout
```

Delay runs after retrieval/model and **before** first `meta`, so the browser times out at ~3s while server work continues (~8s) — the UI must not render a false “no results” answer.

## 4. Decision

| Observation                          | Action                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------ |
| Client timeout without server `meta` | Treat as `outcome: timeout`; show fallback panel, not an assistant answer.           |
| No id on timeout reports             | **Fix:** allocate id in the browser before SSE; show copy control on degraded paths. |
| Ambiguous slow layer                 | Use inject envs + `slowestStage` in logs before tuning indexes vs LLM timeouts.      |

## 5. Fix shipped (minimal)

1. **Contract:** optional `requestId` on chat query; `resolveChatRequestId` + `CHAT_REQUEST_ID_HEADER` in `@ai-search-portal/contracts`.
2. **Gateway + agent-runtime:** propagate id; response header on SSE.
3. **UI:** `ChatRequestIdCopy`, timeout **retry**, `data-testid="chat-request-id-visible"` for E2E.
4. **Tooling:** `pnpm run debug:chat-stages` for before/after timings.

## 6. Before / after (VM, Node 24.22.2)

| Scenario                                    | `clientMetaMs` | `retrieval` | `model` | `postProcessing` | `slowestStage` |
| ------------------------------------------- | -------------: | ----------: | ------: | ---------------: | -------------- |
| Baseline (orders query)                     |             ~4 |          ~1 |      ~0 |               ~1 | postProcessing |
| `AGENT_CHAT_INJECT_RETRIEVAL_DELAY_MS=6000` |          ~6010 |       ~6008 |      ~0 |               ~1 | **retrieval**  |
| `AGENT_CHAT_INJECT_DELAY_MS=8000`           |          ~8012 |          ~1 |   ~8000 |               ~2 | **model**      |

| UX                 | Before (#150)          | After (this change)                         |
| ------------------ | ---------------------- | ------------------------------------------- |
| Timeout request ID | Only if `meta` arrived | Client id immediately; visible copy + retry |
| Header round-trip  | Server-generated only  | Client id echoed on `X-Request-Id`          |

## 7. Regression guards

- `app/test/contracts/chat-request-id.test.ts`
- `pnpm --filter @ai-search-portal/agent-core test -- chat-observability`
- `app/test/routes/api.chat.route.test.ts` (SSE `x-request-id` echo)
- `pnpm run test:e2e:ai-search` and `pnpm run test:e2e:ai-search:timeout`

## 8. What the user sees

- **Answered:** normal assistant turn; request id available to tests (`sr-only`).
- **Timeout:** alert + manual takeover panel with **Request ID** (copy) and **Try AI again**; catalog links use `intent=ai-fallback`.
- **No result:** explicit copy and `intent=manual` catalog links — not the timeout panel.

## Related code

- Contracts: `packages/shared-contracts/src/chat.contract.ts`, `chat-request-id.ts`
- Stream: `packages/agent-core/src/stream.ts`, `chat-observability.ts`
- Script: `scripts/chat-stage-timings.mjs`
- Gateway: `app/routes/api.chat.ts`, `app/services/chat-gateway.server.ts`
- UI: `ChatInterface.tsx`, `AiFallbackPanel.tsx`, `ChatRequestIdCopy.tsx`
