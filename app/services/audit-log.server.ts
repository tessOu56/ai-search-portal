/**
 * Audit log 最小落盤（agentic 階段五先遣）。
 * 預設 in-memory（Vercel serverless 檔案系統唯讀）；設 AUDIT_LOG_PATH 時
 * 另 append JSONL（本機/自架環境）。Workers + D1 時同步寫入 audit_events 表。
 * Vercel preview keeps a signed cookie journal so review and audit survive
 * the next request. See preview-governance-journal.server.ts.
 */

import {
  type AuditEventContract,
  auditEventSchema,
  userRoleSchema,
} from "@ai-search-portal/contracts";
import {
  type AuditEventRow,
  D1AuditLog,
} from "@ai-search-portal/governance-domain";
import { z } from "zod";

import { getD1FromContext } from "~/services/access-request-store.server";
import { isWorkersRuntime } from "~/shared/runtime.server";

const memoryStore: AuditEventContract[] = [];

function tryAppendJsonl(event: AuditEventContract): void {
  if (isWorkersRuntime()) return;
  const logPath = process.env.AUDIT_LOG_PATH?.trim();
  if (!logPath) return;
  void (async () => {
    try {
      const [fs, pathMod] = await Promise.all([
        import("node:fs"),
        import("node:path"),
      ]);
      fs.mkdirSync(pathMod.dirname(logPath), { recursive: true });
      fs.appendFileSync(logPath, `${JSON.stringify(event)}\n`, "utf8");
    } catch {
      // Workers / read-only FS: in-memory only
    }
  })();
}

export type AppendAuditInput = Omit<AuditEventContract, "id" | "at">;

const auditReasonsSchema = z.array(z.string());

function parseReasonsJson(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = auditReasonsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function rowToContract(row: AuditEventRow): AuditEventContract | null {
  const roleParsed = userRoleSchema.safeParse(row.actor_role ?? "analyst");
  if (!roleParsed.success) return null;
  const reasonsRaw: string | null = row.reasons_json;
  const reasons = parseReasonsJson(reasonsRaw);
  const parsed = auditEventSchema.safeParse({
    id: row.id,
    at: row.created_at,
    action: row.action,
    actor: {
      role: roleParsed.data,
      ...(row.actor_id ? { id: row.actor_id } : {}),
    },
    resource: {
      type: row.resource_type ?? "metadata_asset",
      id: row.resource_id ?? "",
    },
    decisionId: row.decision_id ?? row.id,
    ...(row.request_id ? { requestId: row.request_id } : {}),
    outcome: row.outcome,
    requireAudit: Boolean(row.require_audit),
    reasons,
  });
  return parsed.success ? parsed.data : null;
}

/**
 * 寫入 audit 事件。回傳實際寫入的事件；失敗回傳 null（呼叫端據此決定 auditLogged）。
 */
export function appendAuditEvent(
  input: AppendAuditInput
): AuditEventContract | null {
  try {
    const event = auditEventSchema.parse({
      ...input,
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
    });
    memoryStore.push(event);
    tryAppendJsonl(event);
    return event;
  } catch {
    return null;
  }
}

/** Workers / D1：記憶體 + D1 雙寫（查詢以 D1 為準）。 */
export async function appendAuditEventAsync(
  input: AppendAuditInput,
  context?: unknown
): Promise<AuditEventContract | null> {
  const event = appendAuditEvent(input);
  const db = getD1FromContext(context);
  if (event && db) {
    try {
      await new D1AuditLog(db).appendPersisted(event);
    } catch {
      // D1 write failure: in-memory still holds the event for this isolate.
    }
  }
  return event;
}

const AUDIT_QUERY_FETCH_CAP = 5_000;

/** All events newest-first (bounded for in-process governance queries). */
export function listAllAuditEvents(): AuditEventContract[] {
  return [...memoryStore].reverse();
}

/** 由新到舊列出事件（本機 / 無 D1）。 */
export function listAuditEvents(limit = 50): {
  data: AuditEventContract[];
  total: number;
} {
  const bounded = Math.max(1, Math.min(limit, 200));
  return {
    data: listAllAuditEvents().slice(0, bounded),
    total: memoryStore.length,
  };
}

async function listAllAuditEventsFromD1(
  context?: unknown
): Promise<AuditEventContract[] | null> {
  const db = getD1FromContext(context);
  if (!db) return null;
  try {
    const repo = new D1AuditLog(db);
    const rows = await repo.listRows(AUDIT_QUERY_FETCH_CAP);
    return rows
      .map((row) => rowToContract(row))
      .filter((event): event is AuditEventContract => event !== null);
  } catch {
    return null;
  }
}

/** 列出事件；有 D1 時從 D1 讀取（跨 isolate 可見）。 */
export async function listAuditEventsAsync(
  limit = 50,
  context?: unknown
): Promise<{ data: AuditEventContract[]; total: number }> {
  const bounded = Math.max(1, Math.min(limit, 200));
  const db = getD1FromContext(context);
  if (!db) {
    return listAuditEvents(bounded);
  }
  try {
    const repo = new D1AuditLog(db);
    const rows = await repo.listRows(bounded);
    const total = await repo.count();
    const data = rows
      .map((row) => rowToContract(row))
      .filter((event): event is AuditEventContract => event !== null);
    return { data, total };
  } catch {
    return listAuditEvents(bounded);
  }
}

/** Full audit inventory for server-side facet filter + cursor slice. */
export async function listAllAuditEventsAsync(
  context?: unknown
): Promise<{ events: AuditEventContract[]; total: number }> {
  const fromD1 = await listAllAuditEventsFromD1(context);
  if (fromD1) {
    try {
      const db = getD1FromContext(context);
      const total = db ? await new D1AuditLog(db).count() : fromD1.length;
      return { events: fromD1, total };
    } catch {
      // fall through
    }
  }
  const events = listAllAuditEvents();
  return { events, total: memoryStore.length };
}

/** 測試用：清空 in-memory store。 */
export function resetAuditLogForTest(): void {
  memoryStore.length = 0;
}

/** Oldest-first snapshot for the preview governance journal. */
export function snapshotAuditMemory(): AuditEventContract[] {
  return [...memoryStore];
}

/** Replace in-memory audit events from a verified preview journal. */
export function replaceAuditMemory(events: AuditEventContract[]): void {
  memoryStore.length = 0;
  for (const event of events) {
    const parsed = auditEventSchema.safeParse(event);
    if (parsed.success) memoryStore.push(parsed.data);
  }
}
