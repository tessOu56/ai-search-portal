import {
  CHAT_REQUEST_ID_HEADER,
  chatQueryParamsSchema,
  resolveChatRequestId,
} from "@ai-search-portal/contracts";
import type { LoaderFunctionArgs } from "react-router";
import { eventStream } from "remix-utils/sse/server";

import {
  getTraceIdFromRequest,
  pipeAgentHttpToStableSse,
  pipeLocalAgentCoreToStableSse,
  resolveAgentRuntimeUrl,
} from "~/services/chat-gateway.server";
import { parsePackIdFromRequest } from "~/services/context-pack.server";
import {
  rejectIfRateLimited,
  requirePrincipal,
} from "~/services/route-guard.server";
import { resolveScopeClassificationsFromRequest } from "~/services/scope-param.server";
import { getLocale, type Locale } from "~/shared/i18n";
import { localeForMarketingPath } from "~/shared/locale-path";

async function resolveChatLocale(
  request: Request,
  explicit: Locale | undefined
): Promise<Locale> {
  if (explicit) return explicit;
  const referer = request.headers.get("Referer");
  if (referer) {
    try {
      const fromPath = localeForMarketingPath(new URL(referer).pathname);
      if (fromPath) return fromPath;
    } catch {
      // Ignore a malformed Referer and keep the request locale.
    }
  }
  return getLocale(request);
}

const STABLE_FAILURE = {
  message: "Chat temporarily unavailable. Please try again.",
  code: "chat_gateway_error",
} as const;

function resolveChatPackId(
  request: Request,
  url: URL,
  query: string,
  journeyTask?: string
): string {
  const taskPack =
    journeyTask === "daily-orders" ? "metalcraft-studio" : undefined;
  const enterpriseQuery =
    /\borders\b|訂單|pii|個資|customer_profile|lineage|血緣|upstream/i.test(
      query
    );
  const packFromQuery = url.searchParams.get("pack")?.trim();
  return (
    taskPack ??
    (packFromQuery ||
      (enterpriseQuery ? "enterprise-mau" : parsePackIdFromRequest(request)))
  );
}

export async function loader({ request }: LoaderFunctionArgs) {
  const limited = rejectIfRateLimited(request, "chat");
  if (limited) return limited;

  const auth = requirePrincipal(request);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);
  const parsed = chatQueryParamsSchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    sessionId: url.searchParams.get("sessionId") ?? undefined,
    requestId: url.searchParams.get("requestId") ?? undefined,
    locale: url.searchParams.get("locale") ?? undefined,
  });

  if (!parsed.success) {
    return new Response("Missing or invalid query", { status: 400 });
  }

  const traceId = getTraceIdFromRequest(request);
  const requestId = resolveChatRequestId({
    header: request.headers.get(CHAT_REQUEST_ID_HEADER),
    query: parsed.success ? parsed.data.requestId : undefined,
  });
  const agentBaseUrl = resolveAgentRuntimeUrl();
  const locale = await resolveChatLocale(request, parsed.data.locale);
  const journeyTask = url.searchParams.get("task")?.trim() || undefined;
  const packId = resolveChatPackId(request, url, parsed.data.q, journeyTask);
  const scopeClassifications = resolveScopeClassificationsFromRequest(
    request
  ) ?? ["public", "internal", "PII", "confidential"];

  return eventStream(
    request.signal,
    (send, close) => {
      void (async () => {
        try {
          console.warn(
            JSON.stringify({
              type: "chat.request",
              requestId,
              traceId,
              queryLength: parsed.data.q.length,
            })
          );
          const stableSend = (args: { event: string; data: string }) => {
            send({ event: args.event, data: args.data });
          };

          if (agentBaseUrl) {
            await pipeAgentHttpToStableSse({
              agentBaseUrl,
              query: parsed.data.q,
              sessionId: parsed.data.sessionId,
              traceId,
              requestId,
              locale,
              traceparent: request.headers.get("traceparent") ?? undefined,
              signal: request.signal,
              send: stableSend,
            });
          } else {
            await pipeLocalAgentCoreToStableSse({
              query: parsed.data.q,
              sessionId: parsed.data.sessionId,
              traceId,
              requestId,
              packId,
              journeyTask,
              locale,
              scopeClassifications,
              send: stableSend,
            });
          }
        } catch {
          send({
            event: "failure",
            data: JSON.stringify(STABLE_FAILURE),
          });
        } finally {
          close();
        }
      })();

      return () => {};
    },
    {
      headers: {
        [CHAT_REQUEST_ID_HEADER]: requestId,
      },
    }
  );
}
