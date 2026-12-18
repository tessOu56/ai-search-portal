/**
 * Cross-cutting observability contracts: structured API errors and health diagnostics.
 */

import { z } from "zod";

import { chatRequestIdSchema } from "./chat-request-id.js";

export const structuredApiErrorSchema = z.object({
  error: z.string().min(1),
  code: z.string().min(1),
  requestId: chatRequestIdSchema,
  timestamp: z.string().min(1),
});

export type StructuredApiError = z.infer<typeof structuredApiErrorSchema>;

export const apiStorageModeSchema = z.enum([
  "d1",
  "memory",
  "memory_jsonl",
  "unknown",
]);

export const apiAuthModeSchema = z.enum([
  "bearer_and_session",
  "not_configured",
]);

export const apiAgentModeSchema = z.enum(["live_llm", "offline_fixture"]);

export const healthResponseSchema = z.object({
  data: z.object({
    status: z.literal("ok"),
    requestId: chatRequestIdSchema,
    timestamp: z.string().min(1),
    runtime: z.object({
      plane: z.enum(["node", "workers"]),
      storageMode: apiStorageModeSchema,
      authMode: apiAuthModeSchema,
      agentMode: apiAgentModeSchema,
    }),
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export function buildStructuredApiError(input: {
  error: string;
  code: string;
  requestId: string;
  timestamp?: string;
}): StructuredApiError {
  return structuredApiErrorSchema.parse({
    ...input,
    timestamp: input.timestamp ?? new Date().toISOString(),
  });
}
