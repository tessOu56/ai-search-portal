import { streamChatInternalEvents } from "@ai-search-portal/agent-core";
import {
  CHAT_REQUEST_ID_HEADER,
  chatQueryParamsSchema,
  resolveChatRequestId,
} from "@ai-search-portal/contracts";
import { type Context, Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";

import { requireAgentRuntimeToken } from "./auth.js";

const corsOrigin = process.env.CORS_ORIGIN;

function getTraceId(c: Context): string | undefined {
  const tp = c.req.header("traceparent");
  if (tp) {
    const parts = tp.split("-");
    if (parts.length >= 4 && parts[1]) return parts[1];
  }
  return c.req.header("x-trace-id") ?? undefined;
}
const DEV_ORIGINS = ["http://localhost:3000", "http://localhost:5173"];
const origin =
  corsOrigin === undefined || corsOrigin === ""
    ? DEV_ORIGINS
    : corsOrigin.split(",").map((s) => s.trim());

export const app = new Hono();

app.use(
  "*",
  cors({
    origin,
    allowMethods: ["GET", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "traceparent",
      "tracestate",
      "x-trace-id",
      CHAT_REQUEST_ID_HEADER,
    ],
    exposeHeaders: [CHAT_REQUEST_ID_HEADER],
  })
);

app.get("/health", (c) => c.json({ ok: true }));

app.use("/v1/chat/stream", requireAgentRuntimeToken);

/**
 * Agent 對內 HTTP：**內部** SSE（internal.*）。Gateway 負責映射為對外穩定事件。
 */
app.get("/v1/chat/stream", (c) => {
  const raw = {
    q: c.req.query("q") ?? "",
    sessionId: c.req.query("sessionId"),
    requestId: c.req.query("requestId"),
    locale: c.req.query("locale"),
  };
  const parsed = chatQueryParamsSchema.safeParse(raw);
  if (!parsed.success) {
    return c.text("Missing or invalid query", 400);
  }

  const traceId = getTraceId(c);
  const requestId = resolveChatRequestId({
    header: c.req.header(CHAT_REQUEST_ID_HEADER),
    query: parsed.data.requestId,
  });
  c.header(CHAT_REQUEST_ID_HEADER, requestId);
  console.warn(
    JSON.stringify({
      type: "chat.request",
      requestId,
      traceId,
      queryLength: parsed.data.q.length,
    })
  );

  return streamSSE(c, async (stream) => {
    for await (const part of streamChatInternalEvents({
      query: parsed.data.q,
      traceId,
      requestId,
      locale: parsed.data.locale,
      emitMockToolStatus: true,
      includeRagSteps: true,
    })) {
      await stream.writeSSE({
        event: part.event,
        data: part.data,
      });
    }
  });
});
