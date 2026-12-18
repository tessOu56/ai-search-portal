import type { SearchTimeoutIncidentArtifact } from "@ai-search-portal/contracts";
import { Link } from "react-router";

import {
  ProductPageHeader,
  ProductPageShell,
} from "~/components/shared/product/ProductPageShell";
import { Panel } from "~/components/ui/Panel";
import { Stack } from "~/components/ui/Stack";
import { StatusChip } from "~/components/ui/StatusChip";
import { API_CATALOG_SEARCH } from "~/shared/api/paths";

type SearchTimeoutCaseStudyPageProps = {
  artifact: SearchTimeoutIncidentArtifact;
};

function formatMs(ms: number): string {
  return `${ms} ms`;
}

/** Surface tag: developer */
export function SearchTimeoutCaseStudyPage({
  artifact,
}: SearchTimeoutCaseStudyPageProps) {
  const requestId = artifact.fixtureRequestId;
  const before = artifact.rows.find((r) => r.mode === "before_fix");
  const after = artifact.rows.find((r) => r.mode === "after_fix");

  return (
    <ProductPageShell current="APIs">
      <ProductPageHeader
        extra={
          <StatusChip status="neutral">
            Case study · cross-layer trace
          </StatusChip>
        }
        title="Search timeout incident"
        description="One request ID traced from the browser through the React Router BFF middleware into the upstream search adapter, with reproducible before/after timings from the in-repo harness."
      />
      <Stack gap="md" className="section-dense max-w-3xl">
        <Panel>
          <Stack gap="sm">
            <h2 className="font-display text-type-20 font-medium text-foreground">
              Problem and correlation id
            </h2>
            <p className="text-type-14 text-muted-foreground">
              Anonymous catalog search appeared hung when the upstream index
              exceeded the BFF deadline. Operators could not match UI reports to
              logs. Correlation uses{" "}
              <code className="text-type-12">X-Request-Id</code> and query{" "}
              <code className="text-type-12">requestId</code> on{" "}
              <code className="text-type-12">{API_CATALOG_SEARCH}</code>.
            </p>
            <p className="font-mono text-type-12 text-foreground">
              {requestId}
            </p>
          </Stack>
        </Panel>

        <Panel>
          <Stack gap="sm">
            <h2 className="font-display text-type-20 font-medium text-foreground">
              Trace timeline (three layers)
            </h2>
            <ol className="list-decimal space-y-2 pl-5 text-type-14 text-muted-foreground">
              <li>
                <strong className="text-foreground">Browser</strong> — issues
                fetch with client-generated id before awaiting the BFF.
              </li>
              <li>
                <strong className="text-foreground">BFF middleware</strong> —
                resolves id, logs{" "}
                <code className="text-type-12">catalog.search.request</code>,
                applies deadline + stage timings (
                <code className="text-type-12">
                  app/middleware/catalog-search-bff.server.ts
                </code>
                ).
              </li>
              <li>
                <strong className="text-foreground">Upstream adapter</strong> —
                simulated HTTP dependency with inject delay (
                <code className="text-type-12">
                  app/services/upstream-search-adapter.server.ts
                </code>
                ); fixed mode propagates{" "}
                <code className="text-type-12">AbortController</code>.
              </li>
            </ol>
          </Stack>
        </Panel>

        <Panel>
          <Stack gap="sm">
            <h2 className="font-display text-type-20 font-medium text-foreground">
              Ownership boundary
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-type-14 text-muted-foreground">
              <li>
                <strong className="text-foreground">Portal (Tess)</strong> — BFF
                deadline, abort propagation, degraded local fallback rows,
                structured trace JSON, and this case-study harness.
              </li>
              <li>
                <strong className="text-foreground">
                  Upstream search service
                </strong>
                — index latency and SLA (simulated here via{" "}
                <code className="text-type-12">
                  UPSTREAM_SEARCH_INJECT_DELAY_MS
                </code>
                ).
              </li>
            </ul>
          </Stack>
        </Panel>

        <Panel>
          <Stack gap="sm">
            <h2 className="font-display text-type-20 font-medium text-foreground">
              Ruled-out hypotheses
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-type-14 text-muted-foreground">
              <li>
                Rate limit — same bucket as knowledge search; no 429 in repro.
              </li>
              <li>
                Empty catalog corpus — degraded path still returns local
                fallback rows.
              </li>
              <li>
                Browser EventSource — search uses ordinary fetch, not SSE.
              </li>
            </ul>
          </Stack>
        </Panel>

        <Panel>
          <Stack gap="sm">
            <h2 className="font-display text-type-20 font-medium text-foreground">
              Fix
            </h2>
            <p className="text-type-14 text-muted-foreground">
              Enable bounded wait with{" "}
              <code className="text-type-12">CATALOG_SEARCH_TIMEOUT_FIX=1</code>{" "}
              (default on): BFF passes an abort signal into the adapter, caps
              wait at{" "}
              <code className="text-type-12">
                CATALOG_SEARCH_BFF_DEADLINE_MS
              </code>
              , returns outcome{" "}
              <code className="text-type-12">upstream_timeout</code> with
              fallback rows instead of hanging.
            </p>
          </Stack>
        </Panel>

        <Panel>
          <Stack gap="sm">
            <h2 className="font-display text-type-20 font-medium text-foreground">
              Measured before / after (artifact)
            </h2>
            <p className="text-type-12 text-muted-foreground">
              Generated at {artifact.generatedAt} · Node {artifact.nodeVersion}{" "}
              · source:{" "}
              <code className="text-type-12">
                content/case-studies/search-timeout-incident.json
              </code>
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-type-14">
                <thead>
                  <tr className="border-b border-border text-type-12 text-muted-foreground">
                    <th className="py-2 pr-4">Mode</th>
                    <th className="py-2 pr-4">Outcome</th>
                    <th className="py-2 pr-4">Observed wait</th>
                    <th className="py-2 pr-4">Upstream stage</th>
                  </tr>
                </thead>
                <tbody>
                  {[before, after].map((row) =>
                    row ? (
                      <tr key={row.mode} className="border-border/60 border-b">
                        <td className="py-2 pr-4 font-mono text-type-12">
                          {row.mode}
                        </td>
                        <td className="py-2 pr-4">{row.outcome}</td>
                        <td className="py-2 pr-4">
                          {formatMs(row.observedWaitMs)}
                        </td>
                        <td className="py-2 pr-4">
                          {formatMs(row.stageTimingsMs.upstream)}
                        </td>
                      </tr>
                    ) : null
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-type-14 text-muted-foreground">
              Re-run: <code className="text-type-12">{artifact.command}</code>
            </p>
          </Stack>
        </Panel>

        <Panel>
          <Stack gap="sm">
            <h2 className="font-display text-type-20 font-medium text-foreground">
              Regression tests
            </h2>
            <ul className="list-disc space-y-2 pl-5 font-mono text-type-12 text-muted-foreground">
              <li>app/services/upstream-search-adapter.server.test.ts</li>
              <li>app/test/routes/api.catalog.search.route.test.ts</li>
              <li>e2e/case-study-search-timeout.spec.ts</li>
            </ul>
            <p className="text-type-14">
              <Link
                to="/developers"
                className="text-primary underline underline-offset-4"
              >
                Developer hub
              </Link>
            </p>
          </Stack>
        </Panel>
      </Stack>
    </ProductPageShell>
  );
}
