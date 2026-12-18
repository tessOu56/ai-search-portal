import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { runSearchTimeoutIncidentHarness } from "~/middleware/search-timeout-incident.server";

const reportPath = path.join(
  process.cwd(),
  "content",
  "case-studies",
  "search-timeout-incident.json"
);

describe("search timeout incident harness", () => {
  it("records before/after measurements to content/case-studies/search-timeout-incident.json", async () => {
    process.env.UPSTREAM_SEARCH_INJECT_DELAY_MS = "8000";
    process.env.CATALOG_SEARCH_BFF_DEADLINE_MS = "3000";

    const artifact = await runSearchTimeoutIncidentHarness();

    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, `${JSON.stringify(artifact, null, 2)}\n`);

    const before = artifact.rows.find((r) => r.mode === "before_fix");
    const after = artifact.rows.find((r) => r.mode === "after_fix");
    if (!before || !after) {
      throw new Error("Harness artifact missing before_fix or after_fix row");
    }
    expect(before.outcome).toBe("ok");
    expect(after.outcome).toBe("upstream_timeout");
    expect(after.observedWaitMs).toBeLessThan(before.observedWaitMs);
    expect(artifact.fixtureRequestId).toBe(before.requestId);
  }, 30_000);
});
