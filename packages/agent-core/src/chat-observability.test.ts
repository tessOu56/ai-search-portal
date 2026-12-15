import { describe, expect, it, vi } from "vitest";

import {
  isEnglishDominantQuery,
  readChatInjectDelayMs,
} from "./chat-observability.js";
import { buildLuiResponse } from "./lui-mock.js";
import { streamChatInternalEvents } from "./stream.js";

describe("chat observability helpers", () => {
  it("detects English-dominant queries", () => {
    expect(isEnglishDominantQuery("Find APIs related to orders")).toBe(true);
    expect(isEnglishDominantQuery("什麼是 API gateway")).toBe(false);
  });

  it("reads inject delay from env with cap", () => {
    vi.stubEnv("AGENT_CHAT_INJECT_DELAY_MS", "5000");
    expect(readChatInjectDelayMs()).toBe(5000);
    vi.stubEnv("AGENT_CHAT_INJECT_DELAY_MS", "not-a-number");
    expect(readChatInjectDelayMs()).toBe(0);
    vi.unstubAllEnvs();
  });
});

describe("buildLuiResponse no_result", () => {
  it("returns English no-result copy for unmatched English queries", () => {
    const response = buildLuiResponse("zz_no_catalog_match_xyzzy_99", {
      packId: "metalcraft-studio",
    });
    expect(response.outcome).toBe("no_result");
    expect(response.summary).toMatch(/No direct catalog match/i);
    expect(response.nextActions?.[0]?.href).toContain("intent=manual");
    expect(response.nextActions?.[0]?.href).toContain(
      "zz_no_catalog_match_xyzzy_99"
    );
  });
});

describe("streamChatInternalEvents request metadata", () => {
  it("emits requestId, outcome, and stage timings on meta and final", async () => {
    const events: Array<{ event: string; data: string }> = [];
    for await (const part of streamChatInternalEvents({
      query: "zz_no_catalog_match_xyzzy_stream",
      requestId: "00000000-0000-4000-8000-000000000001",
      packId: "metalcraft-studio",
      emitMockToolStatus: false,
      includeRagSteps: false,
      executeItemsLookup: false,
      executeMetadataLookup: false,
    })) {
      events.push(part);
    }
    const meta = events.find((e) => e.event === "internal.meta");
    const fin = events.find((e) => e.event === "internal.final");
    expect(meta).toBeDefined();
    expect(fin).toBeDefined();
    if (!meta || !fin) throw new Error("expected meta and final events");
    const metaJson = JSON.parse(meta.data) as {
      requestId: string;
      outcome: string;
      stageTimingsMs: { retrieval: number; model: number };
    };
    expect(metaJson.requestId).toBe("00000000-0000-4000-8000-000000000001");
    expect(metaJson.outcome).toBe("no_result");
    expect(metaJson.stageTimingsMs.retrieval).toBeGreaterThanOrEqual(0);
    const finJson = JSON.parse(fin.data) as {
      requestId: string;
      stageTimingsMs: { postProcessing: number };
    };
    expect(finJson.requestId).toBe("00000000-0000-4000-8000-000000000001");
    expect(finJson.stageTimingsMs.postProcessing).toBeGreaterThanOrEqual(0);
  });

  it("attributes injected retrieval delay to the retrieval stage", async () => {
    const events: Array<{ event: string; data: string }> = [];
    for await (const part of streamChatInternalEvents({
      query: "orders",
      packId: "metalcraft-studio",
      injectRetrievalDelayMs: 50,
      emitMockToolStatus: false,
      includeRagSteps: false,
      executeItemsLookup: false,
      executeMetadataLookup: false,
    })) {
      events.push(part);
    }
    const meta = events.find((e) => e.event === "internal.meta");
    expect(meta).toBeDefined();
    if (!meta) throw new Error("expected meta");
    const metaJson = JSON.parse(meta.data) as {
      stageTimingsMs: { retrieval: number; model: number };
    };
    expect(metaJson.stageTimingsMs.retrieval).toBeGreaterThanOrEqual(45);
    expect(metaJson.stageTimingsMs.model).toBeLessThan(
      metaJson.stageTimingsMs.retrieval
    );
  });
});
