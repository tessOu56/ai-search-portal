/**
 * D1-backed repository for access requests — durable storage for Workers.
 * Replaces the in-memory Map that caused isolate-split issues.
 */

import type {
  AccessApplicationContract,
  PolicyDecisionContract,
} from "@ai-search-portal/contracts";
import { accessApplicationSchema } from "@ai-search-portal/contracts";

import type {
  AccessApplicationListFilter,
  AccessRequestRepository,
} from "./repository.js";

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<D1ExecResult>;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(colName?: string): Promise<T | null>;
  run(): Promise<D1Result>;
  all<T = unknown>(): Promise<D1Result<T>>;
  raw<T = unknown>(options?: { columnNames?: boolean }): Promise<T[]>;
}

interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  meta: {
    duration: number;
    changes: number;
    last_row_id: number;
    rows_read: number;
    rows_written: number;
  };
}

interface D1ExecResult {
  count: number;
  duration: number;
}

interface AccessRequestRow {
  id: string;
  asset_id: string;
  asset_name: string;
  purpose: string;
  role: string;
  requester_id: string;
  status: string;
  permission_status: string;
  owner: string;
  created_at: string;
  updated_at: string;
  decision_json: string | null;
  terms_accepted_json: string | null;
}

function rowToContract(
  row: AccessRequestRow
): AccessApplicationContract | null {
  try {
    const decision = row.decision_json
      ? (JSON.parse(row.decision_json) as PolicyDecisionContract)
      : undefined;
    const termsAccepted = row.terms_accepted_json
      ? (JSON.parse(row.terms_accepted_json) as string[])
      : undefined;

    return accessApplicationSchema.parse({
      id: row.id,
      assetId: row.asset_id,
      assetName: row.asset_name,
      purpose: row.purpose,
      role: row.role,
      requesterId: row.requester_id,
      status: row.status,
      permissionStatus: row.permission_status,
      owner: row.owner,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      decision,
      termsAccepted,
    });
  } catch {
    return null;
  }
}

function contractToRow(contract: AccessApplicationContract): Omit<
  AccessRequestRow,
  "decision_json" | "terms_accepted_json"
> & {
  decision_json: string | null;
  terms_accepted_json: string | null;
} {
  return {
    id: contract.id,
    asset_id: contract.assetId,
    asset_name: contract.assetName,
    purpose: contract.purpose,
    role: contract.role,
    requester_id: contract.requesterId,
    status: contract.status,
    permission_status: contract.permissionStatus,
    owner: contract.owner,
    created_at: contract.createdAt,
    updated_at: contract.updatedAt,
    decision_json: contract.decision ? JSON.stringify(contract.decision) : null,
    terms_accepted_json: contract.termsAccepted
      ? JSON.stringify(contract.termsAccepted)
      : null,
  };
}

export class D1AccessRequestRepository implements AccessRequestRepository {
  constructor(private readonly db: D1Database) {}

  get(_id: string): AccessApplicationContract | null {
    throw new Error(
      "D1Repository.get() is async-only. Use getAsync() instead."
    );
  }

  async getAsync(id: string): Promise<AccessApplicationContract | null> {
    const row = await this.db
      .prepare("SELECT * FROM access_requests WHERE id = ?")
      .bind(id)
      .first<AccessRequestRow>();

    if (!row) return null;
    return rowToContract(row) ?? null;
  }

  list(_filter?: AccessApplicationListFilter): AccessApplicationContract[] {
    throw new Error(
      "D1Repository.list() is async-only. Use listAsync() instead."
    );
  }

  async listAsync(
    filter?: AccessApplicationListFilter
  ): Promise<AccessApplicationContract[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter?.requesterId) {
      conditions.push("requester_id = ?");
      params.push(filter.requesterId);
    }
    if (filter?.assetId) {
      conditions.push("asset_id = ?");
      params.push(filter.assetId);
    }
    if (filter?.status) {
      conditions.push("status = ?");
      params.push(filter.status);
    }
    if (filter?.pendingOnly) {
      conditions.push("status = 'pending_approval'");
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const query = `SELECT * FROM access_requests ${whereClause} ORDER BY updated_at DESC`;

    const stmt = this.db.prepare(query);
    const boundStmt = params.reduce<D1PreparedStatement>(
      (s, p) => s.bind(p),
      stmt
    );
    const result = await boundStmt.all<AccessRequestRow>();

    return result.results
      .map(rowToContract)
      .filter((row): row is AccessApplicationContract => row !== null);
  }

  save(_record: AccessApplicationContract): void {
    throw new Error(
      "D1Repository.save() is async-only. Use saveAsync() instead."
    );
  }

  async saveAsync(record: AccessApplicationContract): Promise<void> {
    const row = contractToRow(record);

    await this.db
      .prepare(
        `INSERT OR REPLACE INTO access_requests (
          id, asset_id, asset_name, purpose, role, requester_id,
          status, permission_status, owner, created_at, updated_at,
          decision_json, terms_accepted_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        row.id,
        row.asset_id,
        row.asset_name,
        row.purpose,
        row.role,
        row.requester_id,
        row.status,
        row.permission_status,
        row.owner,
        row.created_at,
        row.updated_at,
        row.decision_json,
        row.terms_accepted_json
      )
      .run();
  }

  deleteAll(): void {
    throw new Error(
      "D1Repository.deleteAll() is async-only. Use deleteAllAsync() instead."
    );
  }

  async deleteAllAsync(): Promise<void> {
    await this.db.prepare("DELETE FROM access_requests").run();
  }

  async ensureSeedAsync(seeds: AccessApplicationContract[]): Promise<void> {
    for (const seed of seeds) {
      const existing = await this.getAsync(seed.id);
      if (!existing) {
        await this.saveAsync(seed);
      }
    }
  }
}

export interface IdempotencyKeyRow {
  key: string;
  request_id: string;
  created_at: string;
}

export class D1IdempotencyIndex {
  constructor(private readonly db: D1Database) {}

  async remember(key: string, requestId: string): Promise<void> {
    await this.db
      .prepare(
        "INSERT OR REPLACE INTO idempotency_keys (key, request_id, created_at) VALUES (?, ?, ?)"
      )
      .bind(key, requestId, new Date().toISOString())
      .run();
  }

  async resolve(key: string): Promise<string | null> {
    const row = await this.db
      .prepare("SELECT request_id FROM idempotency_keys WHERE key = ?")
      .bind(key)
      .first<{ request_id: string }>();

    return row?.request_id ?? null;
  }

  async clear(): Promise<void> {
    await this.db.prepare("DELETE FROM idempotency_keys").run();
  }
}

export interface AuditEventRow {
  id: string;
  action: string;
  actor_role: string | null;
  actor_id: string | null;
  resource_type: string | null;
  resource_id: string | null;
  decision_id: string | null;
  request_id: string | null;
  outcome: string | null;
  require_audit: number;
  reasons_json: string | null;
  created_at: string;
}

export interface AuditEvent {
  action: string;
  actor?: { role?: string; id?: string };
  resource?: { type?: string; id?: string };
  decisionId?: string;
  requestId?: string;
  outcome?: string;
  requireAudit?: boolean;
  reasons?: string[];
}

export class D1AuditLog {
  constructor(private readonly db: D1Database) {}

  async appendPersisted(event: {
    id: string;
    at: string;
    action: string;
    actor: { role: string; id?: string };
    resource: { type: string; id: string };
    decisionId: string;
    requestId?: string;
    outcome: string;
    requireAudit: boolean;
    reasons: string[];
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO audit_events (
          id, action, actor_role, actor_id, resource_type, resource_id,
          decision_id, request_id, outcome, require_audit, reasons_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        event.id,
        event.action,
        event.actor.role,
        event.actor.id ?? null,
        event.resource.type,
        event.resource.id,
        event.decisionId,
        event.requestId ?? null,
        event.outcome,
        event.requireAudit ? 1 : 0,
        JSON.stringify(event.reasons),
        event.at
      )
      .run();
  }

  async count(): Promise<number> {
    const row = await this.db
      .prepare("SELECT COUNT(*) AS total FROM audit_events")
      .first<{ total: number }>();
    return row?.total ?? 0;
  }

  async listRows(limit = 100): Promise<AuditEventRow[]> {
    const result = await this.db
      .prepare("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT ?")
      .bind(limit)
      .all<AuditEventRow>();
    return result.results;
  }

  async append(event: AuditEvent): Promise<void> {
    const id = crypto.randomUUID();
    await this.db
      .prepare(
        `INSERT INTO audit_events (
          id, action, actor_role, actor_id, resource_type, resource_id,
          decision_id, request_id, outcome, require_audit, reasons_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        event.action,
        event.actor?.role ?? null,
        event.actor?.id ?? null,
        event.resource?.type ?? null,
        event.resource?.id ?? null,
        event.decisionId ?? null,
        event.requestId ?? null,
        event.outcome ?? null,
        event.requireAudit ? 1 : 0,
        event.reasons ? JSON.stringify(event.reasons) : null,
        new Date().toISOString()
      )
      .run();
  }

  async list(limit = 100): Promise<AuditEvent[]> {
    const result = await this.db
      .prepare("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT ?")
      .bind(limit)
      .all<AuditEventRow>();

    return result.results.map((row) => ({
      action: row.action,
      actor:
        row.actor_role || row.actor_id
          ? { role: row.actor_role ?? undefined, id: row.actor_id ?? undefined }
          : undefined,
      resource:
        row.resource_type || row.resource_id
          ? {
              type: row.resource_type ?? undefined,
              id: row.resource_id ?? undefined,
            }
          : undefined,
      decisionId: row.decision_id ?? undefined,
      requestId: row.request_id ?? undefined,
      outcome: row.outcome ?? undefined,
      requireAudit: Boolean(row.require_audit),
      reasons: row.reasons_json
        ? (JSON.parse(row.reasons_json) as string[])
        : undefined,
    }));
  }
}
