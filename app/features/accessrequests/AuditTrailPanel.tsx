import { useLocation } from "react-router";

import { ApiErrorDiagnostics } from "~/components/shared/diagnostics/ApiErrorDiagnostics";
import {
  GovernanceCursorPagination,
  GovernanceExportActions,
  GovernanceListControls,
} from "~/components/shared/governance";
import { Badge } from "~/components/ui/Badge";
import { DataTable } from "~/components/ui/DataTable";
import { EmptyState } from "~/components/ui/EmptyState";
import { Panel } from "~/components/ui/Panel";
import type {
  AuditEventContract,
  GovernanceListMeta,
  StructuredApiError,
} from "~/shared/contracts";
import { useI18n } from "~/shared/i18n/context";

export function AuditTrailPanel({
  events,
  total,
  meta,
  listError,
}: {
  events: AuditEventContract[];
  total: number;
  meta?: GovernanceListMeta;
  listError?: StructuredApiError;
}) {
  const { t } = useI18n();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const matched = meta?.totalMatched ?? events.length;

  return (
    <div className="space-y-section-dense" data-surface="product">
      <header className="flex flex-wrap items-end justify-between gap-stack">
        <div>
          <h1 className="font-display text-type-32 font-medium tracking-tight">
            {t("audit.page.title")}
          </h1>
          <p className="mt-space-8 text-type-14 text-muted-foreground">
            {t("audit.page.lead")}
          </p>
        </div>
        <GovernanceExportActions kind="audit" />
      </header>

      <GovernanceListControls kind="audit" />

      {listError ? (
        <ApiErrorDiagnostics
          message={listError.error}
          requestId={listError.requestId}
        />
      ) : null}

      <Panel>
        <p className="mb-space-12 text-type-14 text-muted-foreground">
          {meta
            ? t("governance.list.showingMatched", {
                shown: String(events.length),
                matched: String(matched),
                total: String(total),
              })
            : t("audit.page.count", {
                shown: String(events.length),
                total: String(total),
              })}
        </p>
        {events.length === 0 ? (
          <EmptyState
            title={t("audit.empty.title")}
            description={t("audit.empty.desc")}
          />
        ) : (
          <div data-testid="audit-trail-table">
            <DataTable
              columns={[
                {
                  key: "at",
                  header: t("audit.col.when"),
                  accessor: (row) => (
                    <time dateTime={row.at}>
                      {new Date(row.at).toLocaleString()}
                    </time>
                  ),
                },
                {
                  key: "action",
                  header: t("audit.col.action"),
                  accessor: (row) => (
                    <code className="text-type-12">{row.action}</code>
                  ),
                },
                {
                  key: "actor",
                  header: t("audit.col.actor"),
                  accessor: (row) => {
                    const idSuffix = row.actor.id ? ` · ${row.actor.id}` : "";
                    return row.actor.role + idSuffix;
                  },
                },
                {
                  key: "resource",
                  header: t("audit.col.resource"),
                  accessor: (row) => `${row.resource.type}:${row.resource.id}`,
                },
                {
                  key: "outcome",
                  header: t("audit.col.outcome"),
                  accessor: (row) => (
                    <Badge variant="outline">{row.outcome}</Badge>
                  ),
                },
                {
                  key: "reasons",
                  header: t("audit.col.rule"),
                  accessor: (row) => (
                    <span className="text-type-12 text-muted-foreground">
                      {row.reasons.join("; ") || "—"}
                    </span>
                  ),
                },
              ]}
              rows={events}
              getRowKey={(row) => row.id}
            />
          </div>
        )}
        <div className="mt-space-16">
          <GovernanceCursorPagination
            pathname={location.pathname}
            searchParams={searchParams}
            meta={meta}
          />
        </div>
      </Panel>
    </div>
  );
}
