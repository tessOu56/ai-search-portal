/**
 * Remix adapter over shared governance-domain store (T-2026-201).
 * Seed + public API preserved for G1/G2 demo and existing callers.
 *
 * This module provides both sync and async versions of store operations:
 * - Sync versions use the process-global in-memory store (Node/dev)
 * - Async versions support D1 on Workers via request context
 *
 * For Workers with D1, loaders/actions should use the async versions with
 * the request context. The sync versions still work for Node SSR and tests.
 */

import type {
  AccessApplicationContract,
  AccessRequestLifecycleStatus,
  PolicyDecisionContract,
} from "@ai-search-portal/contracts";
import { accessApplicationSchema } from "@ai-search-portal/contracts";
import {
  type AccessApplicationListFilter,
  type AccessMutationFailure,
  type AccessMutationResult,
  canTransition,
  createAccessRequestStore,
  D1AccessRequestRepository,
  type D1Database,
  D1IdempotencyIndex,
  nextStatus,
  permissionFor,
  reviewActionForDecision,
} from "@ai-search-portal/governance-domain";

import {
  type AccessApplicationContext,
  findLatestMatchingAccessApplication,
} from "~/shared/governance/access-application-match";
import governanceApplicationsV1 from "~/test/datasets/v1/governance-applications.json";

export type { AccessMutationFailure, AccessMutationResult };

/**
 * Realistic governance demo seed (T-2026-024 / T-2026-248). Lazily applied on
 * first `listAccessApplications()` call so pure unit tests that never list
 * are unaffected. Fixture SSOT: app/test/datasets/v1/governance-applications.json
 */
const GOVERNANCE_SEED_APPLICATIONS: AccessApplicationContract[] =
  governanceApplicationsV1.map((row) => accessApplicationSchema.parse(row));

/** Exposed for tests asserting seed coverage of the required edge cases. */
export { GOVERNANCE_SEED_APPLICATIONS };

/** Built-in pending seed rows only — never D1 or journal overlays. */
export function listGovernanceSeedPendingApplications(): AccessApplicationContract[] {
  return GOVERNANCE_SEED_APPLICATIONS.filter(
    (row) => row.status === "pending_approval"
  );
}

const store = createAccessRequestStore({
  seed: GOVERNANCE_SEED_APPLICATIONS,
  lazySeed: true,
});

/**
 * Test-only reset. Marks the governance seed as already-applied so tests get
 * a genuinely empty store (no silent reseed on the next list).
 */
export function resetAccessApplicationStore(): void {
  store.reset({ keepSeedSuppressed: true });
}

/**
 * Rebuild the in-memory demo store from seed, then overlay journal rows.
 * Used only by the Vercel preview cookie journal.
 */
export function hydrateInMemoryAccessApplications(
  overlays: AccessApplicationContract[]
): void {
  store.reset({ keepSeedSuppressed: false });
  store.list();
  for (const row of overlays) {
    const parsed = accessApplicationSchema.safeParse(row);
    if (parsed.success) store.repository.save(parsed.data);
  }
}

export function snapshotInMemoryAccessApplications(): AccessApplicationContract[] {
  return store.list();
}

export function rememberIdempotencyKey(key: string, requestId: string): void {
  store.rememberIdempotencyKey(key, requestId);
}

export function resolveIdempotencyKey(
  key: string
): AccessApplicationContract | null {
  return store.resolveIdempotencyKey(key);
}

export async function resolveIdempotencyKeyAsync(
  key: string,
  context?: unknown
): Promise<AccessApplicationContract | null> {
  const db = getD1FromContext(context);
  if (db) {
    const requestId = await new D1IdempotencyIndex(db).resolve(key);
    if (!requestId) return null;
    return getAccessApplicationAsync(requestId, context);
  }
  return store.resolveIdempotencyKey(key);
}

export async function rememberIdempotencyKeyAsync(
  key: string,
  requestId: string,
  context?: unknown
): Promise<void> {
  const db = getD1FromContext(context);
  if (db) {
    await new D1IdempotencyIndex(db).remember(key, requestId);
    return;
  }
  store.rememberIdempotencyKey(key, requestId);
}

export function listAccessApplications(filter?: {
  requesterId?: string;
  assetId?: string;
  status?: AccessRequestLifecycleStatus;
  pendingOnly?: boolean;
}): AccessApplicationContract[] {
  return store.list(filter);
}

/**
 * Most recent application for a requester on a given asset (metadata detail
 * lifecycle stepper — T-186 tool-density polish).
 */
export function getLatestAccessApplicationForAsset(args: {
  assetId: string;
  requesterId: string;
  purpose: AccessApplicationContract["purpose"];
  role: AccessApplicationContract["role"];
}): AccessApplicationContract | null {
  const rows = listAccessApplications({
    assetId: args.assetId,
    requesterId: args.requesterId,
  });
  const context: AccessApplicationContext = {
    assetId: args.assetId,
    requesterId: args.requesterId,
    purpose: args.purpose,
    role: args.role,
  };
  return findLatestMatchingAccessApplication(rows, context);
}

export function getAccessApplication(
  id: string
): AccessApplicationContract | null {
  return store.get(id);
}

export function createAccessApplication(args: {
  id: string;
  assetId: string;
  assetName: string;
  purpose: AccessApplicationContract["purpose"];
  role: AccessApplicationContract["role"];
  requesterId: string;
  status: AccessRequestLifecycleStatus;
  owner: string;
  decision?: PolicyDecisionContract;
  termsAccepted?: string[];
}): AccessApplicationContract {
  return store.create(args);
}

export function reviewAccessApplication(args: {
  id: string;
  decision: "approved" | "denied";
}): AccessMutationResult {
  return store.review(args);
}

export function cancelAccessApplication(args: {
  id: string;
}): AccessMutationResult {
  return store.cancel(args);
}

/** Mark draft / pending_approval rows older than maxAgeMs as expired (G1 demo). */
export function expireStaleAccessApplications(
  maxAgeMs = 7 * 24 * 60 * 60 * 1000,
  now = Date.now()
): AccessApplicationContract[] {
  return store.expireStale(maxAgeMs, now);
}

export function editAccessApplication(args: {
  id: string;
  purpose?: AccessApplicationContract["purpose"];
  role?: AccessApplicationContract["role"];
}): AccessMutationResult {
  return store.edit(args);
}

export function submitDraftAccessApplication(id: string): AccessMutationResult {
  return store.submitDraft(id);
}

/**
 * Apply a lifecycle transition on a D1-loaded row (do not touch in-memory store).
 */
async function mutateD1Status(
  repo: D1AccessRequestRepository,
  current: AccessApplicationContract,
  action: Parameters<typeof canTransition>[1]
): Promise<AccessMutationResult> {
  if (!canTransition(current.status, action)) {
    return { ok: false, reason: "invalid_transition" };
  }
  const status = nextStatus(current.status, action);
  if (!status) {
    return { ok: false, reason: "invalid_transition" };
  }
  const updated = accessApplicationSchema.parse({
    ...current,
    status,
    permissionStatus: permissionFor(status),
    updatedAt: new Date().toISOString(),
  });
  await repo.saveAsync(updated);
  return { ok: true, data: updated };
}

/**
 * Async submit draft that uses D1 when available.
 */
export async function submitDraftAccessApplicationAsync(
  id: string,
  context?: unknown
): Promise<AccessMutationResult> {
  const db = getD1FromContext(context);
  if (db) {
    const repo = new D1AccessRequestRepository(db);
    const current = await repo.getAsync(id);
    if (!current) return { ok: false, reason: "not_found" };
    return mutateD1Status(repo, current, "submit");
  }
  return store.submitDraft(id);
}

/**
 * Extract D1 database from request context (Workers runtime only).
 */
export function getD1FromContext(context: unknown): D1Database | null {
  if (!context || typeof context !== "object") return null;
  const ctx = context as { cloudflare?: { env?: { PORTAL_DB?: D1Database } } };
  return ctx.cloudflare?.env?.PORTAL_DB ?? null;
}

/**
 * Check if running in Workers with D1 available.
 */
export function isD1Available(context: unknown): boolean {
  return getD1FromContext(context) !== null;
}

let d1SeedApplied = false;
const d1SeedLock = new Map<string, Promise<void>>();

async function ensureD1Seed(db: D1Database): Promise<void> {
  if (d1SeedApplied) return;

  const lockKey = "seed";
  if (d1SeedLock.has(lockKey)) {
    return d1SeedLock.get(lockKey);
  }

  const seedPromise = (async () => {
    const repo = new D1AccessRequestRepository(db);
    await repo.ensureSeedAsync(GOVERNANCE_SEED_APPLICATIONS);
    d1SeedApplied = true;
  })();

  d1SeedLock.set(lockKey, seedPromise);
  try {
    await seedPromise;
  } finally {
    d1SeedLock.delete(lockKey);
  }
}

/**
 * Async list that uses D1 when available, falls back to in-memory.
 */
export async function listAccessApplicationsAsync(
  filter?: AccessApplicationListFilter,
  context?: unknown
): Promise<AccessApplicationContract[]> {
  const db = getD1FromContext(context);
  if (db) {
    await ensureD1Seed(db);
    const repo = new D1AccessRequestRepository(db);
    return repo.listAsync(filter);
  }
  return store.list(filter);
}

/**
 * Async get that uses D1 when available, falls back to in-memory.
 */
export async function getAccessApplicationAsync(
  id: string,
  context?: unknown
): Promise<AccessApplicationContract | null> {
  const db = getD1FromContext(context);
  if (db) {
    const repo = new D1AccessRequestRepository(db);
    return repo.getAsync(id);
  }
  return store.get(id);
}

/**
 * Async create that persists to D1 when available.
 * On Workers, write only to D1 so other isolates can see the row.
 */
export async function createAccessApplicationAsync(
  args: {
    id: string;
    assetId: string;
    assetName: string;
    purpose: AccessApplicationContract["purpose"];
    role: AccessApplicationContract["role"];
    requesterId: string;
    status: AccessRequestLifecycleStatus;
    owner: string;
    decision?: PolicyDecisionContract;
    termsAccepted?: string[];
  },
  context?: unknown
): Promise<AccessApplicationContract> {
  const db = getD1FromContext(context);
  if (db) {
    const now = new Date().toISOString();
    const record = accessApplicationSchema.parse({
      id: args.id,
      assetId: args.assetId,
      assetName: args.assetName,
      purpose: args.purpose,
      role: args.role,
      requesterId: args.requesterId,
      status: args.status,
      permissionStatus: permissionFor(args.status),
      owner: args.owner,
      createdAt: now,
      updatedAt: now,
      decision: args.decision,
      termsAccepted: args.termsAccepted,
    });
    const repo = new D1AccessRequestRepository(db);
    await repo.saveAsync(record);
    return record;
  }
  return store.create(args);
}

/**
 * Async review that uses D1 when available.
 */
export async function reviewAccessApplicationAsync(
  args: { id: string; decision: "approved" | "denied" },
  context?: unknown
): Promise<AccessMutationResult> {
  const db = getD1FromContext(context);
  if (db) {
    const repo = new D1AccessRequestRepository(db);
    const current = await repo.getAsync(args.id);
    if (!current) return { ok: false, reason: "not_found" };
    return mutateD1Status(
      repo,
      current,
      reviewActionForDecision(args.decision)
    );
  }
  return store.review(args);
}

/**
 * Async cancel that uses D1 when available.
 */
export async function cancelAccessApplicationAsync(
  args: { id: string },
  context?: unknown
): Promise<AccessMutationResult> {
  const db = getD1FromContext(context);
  if (db) {
    const repo = new D1AccessRequestRepository(db);
    const current = await repo.getAsync(args.id);
    if (!current) return { ok: false, reason: "not_found" };
    return mutateD1Status(repo, current, "cancel");
  }
  return store.cancel(args);
}

/**
 * Async edit that uses D1 when available.
 */
export async function editAccessApplicationAsync(
  args: {
    id: string;
    purpose?: AccessApplicationContract["purpose"];
    role?: AccessApplicationContract["role"];
  },
  context?: unknown
): Promise<AccessMutationResult> {
  const db = getD1FromContext(context);
  if (db) {
    const repo = new D1AccessRequestRepository(db);
    const current = await repo.getAsync(args.id);
    if (!current) return { ok: false, reason: "not_found" };
    if (!canTransition(current.status, "edit")) {
      return { ok: false, reason: "invalid_transition" };
    }
    const updated = accessApplicationSchema.parse({
      ...current,
      purpose: args.purpose ?? current.purpose,
      role: args.role ?? current.role,
      updatedAt: new Date().toISOString(),
    });
    await repo.saveAsync(updated);
    return { ok: true, data: updated };
  }
  return store.edit(args);
}

/**
 * Async expire stale that uses D1 when available.
 * Never expires seed-* rows.
 */
export async function expireStaleAccessApplicationsAsync(
  maxAgeMs = 7 * 24 * 60 * 60 * 1000,
  now = Date.now(),
  context?: unknown
): Promise<AccessApplicationContract[]> {
  const db = getD1FromContext(context);
  if (!db) {
    return store.expireStale(maxAgeMs, now);
  }

  await ensureD1Seed(db);
  const repo = new D1AccessRequestRepository(db);
  const all = await repo.listAsync();
  const expired: AccessApplicationContract[] = [];

  for (const current of all) {
    // Never expire seed-* rows
    if (current.id.startsWith("seed-")) continue;
    if (current.status !== "draft" && current.status !== "pending_approval")
      continue;

    const updatedAt = Date.parse(current.updatedAt);
    if (Number.isNaN(updatedAt) || now - updatedAt < maxAgeMs) continue;

    const updated = accessApplicationSchema.parse({
      ...current,
      status: "expired" as const,
      permissionStatus: "revoked" as const,
      updatedAt: new Date(now).toISOString(),
    });
    await repo.saveAsync(updated);
    expired.push(updated);
  }

  return expired;
}
