import { NX_PLAYGROUND_EVENT_SOURCE_ACCEPTANCE_ID } from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

import { resolveNxPlaygroundEventCollector } from "./nx-playground-event-sources.server";

describe("nx-playground event sources", () => {
  it("resolves acceptance collector nact-tokyo with National Art Center naming", () => {
    const result = resolveNxPlaygroundEventCollector(
      NX_PLAYGROUND_EVENT_SOURCE_ACCEPTANCE_ID
    );
    expect(result.status).toBe("resolved");
    if (result.status === "resolved") {
      expect(result.collector.id).toBe("nact-tokyo");
      expect(result.collector.displayNameEn).toBe(
        "The National Art Center, Tokyo"
      );
      expect(result.collector.displayNameZh).toBe("國立新美術館");
      expect(result.eventPortalUrl).toMatch(/nx-event-portal/);
      expect(result.eventPortalUrl).toMatch(/collector=nact-tokyo/);
      expect(result.officialLink.href).toBe("https://www.nact.jp/");
      expect(result.officialLink.kind).toBe("venue");
    }
  });

  it("returns unknown collector with honest event portal link", () => {
    const result = resolveNxPlaygroundEventCollector("unknown-collector-xyz");
    expect(result.status).toBe("unknown");
    if (result.status === "unknown") {
      expect(result.collectorId).toBe("unknown-collector-xyz");
      expect(result.eventPortalUrl).toMatch(/collector=unknown-collector-xyz/);
    }
  });
});
