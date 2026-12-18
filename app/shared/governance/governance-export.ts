import type {
  AccessApplicationContract,
  AuditEventContract,
} from "@ai-search-portal/contracts";

/**
 * RFC 4180-style CSV cell escaping with formula-injection hardening.
 * Prefixes cells that start with =,+,-,@, tab, or CR so spreadsheet apps
 * do not treat them as formulas.
 */
export function escapeCsvCell(raw: string): string {
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(raw);
  const value = needsFormulaGuard ? `'${raw}` : raw;
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function csvRow(cells: string[]): string {
  return cells.map((c) => escapeCsvCell(c)).join(",");
}

const AUDIT_CSV_HEADERS = [
  "id",
  "at",
  "action",
  "actor_role",
  "actor_id",
  "resource_type",
  "resource_id",
  "decision_id",
  "request_id",
  "outcome",
  "require_audit",
  "reasons",
] as const;

export function auditEventsToCsv(
  events: readonly AuditEventContract[]
): string {
  const lines = [csvRow([...AUDIT_CSV_HEADERS])];
  for (const event of events) {
    lines.push(
      csvRow([
        event.id,
        event.at,
        event.action,
        event.actor.role,
        event.actor.id ?? "",
        event.resource.type,
        event.resource.id,
        event.decisionId,
        event.requestId ?? "",
        event.outcome,
        event.requireAudit ? "true" : "false",
        event.reasons.join("; "),
      ])
    );
  }
  return `${lines.join("\n")}\n`;
}

export function auditEventsToExportJson(
  events: readonly AuditEventContract[],
  total: number,
  meta?: Record<string, unknown>
): string {
  return JSON.stringify(
    {
      data: events,
      total,
      ...(meta ? { meta } : {}),
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

const ACCESS_CSV_HEADERS = [
  "id",
  "asset_id",
  "asset_name",
  "purpose",
  "role",
  "requester_id",
  "status",
  "permission_status",
  "owner",
  "created_at",
  "updated_at",
  "access_expires_at",
  "decision_id",
  "policy_allow",
  "policy_need_approval",
  "policy_require_audit",
] as const;

export function accessApplicationsToCsv(
  apps: readonly AccessApplicationContract[]
): string {
  const lines = [csvRow([...ACCESS_CSV_HEADERS])];
  for (const app of apps) {
    const decision = app.decision;
    lines.push(
      csvRow([
        app.id,
        app.assetId,
        app.assetName,
        app.purpose,
        app.role,
        app.requesterId,
        app.status,
        app.permissionStatus,
        app.owner,
        app.createdAt,
        app.updatedAt,
        app.accessExpiresAt ?? "",
        decision?.decision_id ?? "",
        decision ? String(decision.allow) : "",
        decision ? String(decision.need_approval) : "",
        decision ? String(decision.require_audit) : "",
      ])
    );
  }
  return `${lines.join("\n")}\n`;
}

export function accessApplicationsToExportJson(
  apps: readonly AccessApplicationContract[]
): string {
  return JSON.stringify(
    { data: apps, count: apps.length, exportedAt: new Date().toISOString() },
    null,
    2
  );
}

export function governanceExportFilename(
  kind: "audit" | "access",
  format: "csv" | "json"
): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `${kind}-trail-${stamp}.${format}`;
}
