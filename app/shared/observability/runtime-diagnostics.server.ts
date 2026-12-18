import {
  apiAgentModeSchema,
  apiAuthModeSchema,
  apiStorageModeSchema,
  type HealthResponse,
} from "@ai-search-portal/contracts";

import { isD1Available } from "~/services/access-request-store.server";
import { adminTokenConfigured } from "~/services/auth.server";
import { resolveAgentRuntimeUrl } from "~/services/chat-gateway.server";
import { isWorkersRuntime } from "~/shared/runtime.server";

export function resolveStorageMode(
  context: unknown
): HealthResponse["data"]["runtime"]["storageMode"] {
  if (isD1Available(context)) {
    return apiStorageModeSchema.parse("d1");
  }
  if (isWorkersRuntime()) {
    return apiStorageModeSchema.parse("memory");
  }
  const logPath = process.env.AUDIT_LOG_PATH?.trim();
  if (logPath) {
    return apiStorageModeSchema.parse("memory_jsonl");
  }
  return apiStorageModeSchema.parse("memory");
}

export function resolveAuthMode(): HealthResponse["data"]["runtime"]["authMode"] {
  return apiAuthModeSchema.parse(
    adminTokenConfigured() ? "bearer_and_session" : "not_configured"
  );
}

export function resolveAgentMode(): HealthResponse["data"]["runtime"]["agentMode"] {
  return apiAgentModeSchema.parse(
    resolveAgentRuntimeUrl() ? "live_llm" : "offline_fixture"
  );
}

export function buildRuntimeHealthPayload(
  requestId: string,
  context: unknown
): HealthResponse["data"] {
  return {
    status: "ok",
    requestId,
    timestamp: new Date().toISOString(),
    runtime: {
      plane: isWorkersRuntime() ? "workers" : "node",
      storageMode: resolveStorageMode(context),
      authMode: resolveAuthMode(),
      agentMode: resolveAgentMode(),
    },
  };
}
