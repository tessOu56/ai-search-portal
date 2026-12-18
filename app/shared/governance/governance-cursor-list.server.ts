import type {
  AccessApplicationContract,
  AccessRequestListFacetQuery,
  AuditEventContract,
  AuditListFacetQuery,
  GovernanceAppliedFilters,
  GovernanceListMeta,
} from "@ai-search-portal/contracts";
import {
  GOVERNANCE_LIST_LIMIT_MAX,
  GOVERNANCE_LIST_LIMIT_MIN,
} from "@ai-search-portal/contracts";
import {
  InvalidGovernanceCursorError,
  sliceCursorPage,
  type SortedRow,
} from "@ai-search-portal/governance-domain";

export { InvalidGovernanceCursorError };

function withinDateWindow(iso: string, from?: string, to?: string): boolean {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return false;
  if (from) {
    const fromTs = Date.parse(from);
    if (!Number.isNaN(fromTs) && ts < fromTs) return false;
  }
  if (to) {
    const toTs = Date.parse(to);
    if (!Number.isNaN(toTs) && ts > toTs) return false;
  }
  return true;
}

function appliedFiltersFrom<T extends Record<string, unknown>>(
  input: T
): GovernanceAppliedFilters {
  const out: GovernanceAppliedFilters = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || value === "") continue;
    if (
      typeof value === "string" ||
      typeof value === "boolean" ||
      typeof value === "number"
    ) {
      // Facet keys are bounded contract fields, not user-controlled property names.
      Object.assign(out, { [key]: value });
    }
  }
  return out;
}

export function filterAuditEvents(
  events: AuditEventContract[],
  facets: AuditListFacetQuery
): AuditEventContract[] {
  let rows = events;
  if (facets.action) {
    rows = rows.filter((row) => row.action === facets.action);
  }
  if (facets.status) {
    rows = rows.filter((row) => row.outcome === facets.status);
  }
  if (facets.actor) {
    const needle = facets.actor.toLowerCase();
    rows = rows.filter(
      (row) =>
        row.actor.role.toLowerCase().includes(needle) ||
        (row.actor.id?.toLowerCase().includes(needle) ?? false)
    );
  }
  if (facets.q) {
    const needle = facets.q.toLowerCase();
    rows = rows.filter(
      (row) =>
        row.action.toLowerCase().includes(needle) ||
        row.resource.id.toLowerCase().includes(needle) ||
        row.reasons.some((reason) => reason.toLowerCase().includes(needle))
    );
  }
  if (facets.from || facets.to) {
    rows = rows.filter((row) =>
      withinDateWindow(row.at, facets.from, facets.to)
    );
  }
  return rows;
}

export function filterAccessApplications(
  rows: AccessApplicationContract[],
  facets: AccessRequestListFacetQuery
): AccessApplicationContract[] {
  let filtered = rows;
  if (facets.pendingOnly) {
    filtered = filtered.filter((row) => row.status === "pending_approval");
  }
  if (facets.status) {
    filtered = filtered.filter((row) => row.status === facets.status);
  }
  if (facets.actor) {
    const needle = facets.actor.toLowerCase();
    filtered = filtered.filter((row) =>
      row.requesterId.toLowerCase().includes(needle)
    );
  }
  if (facets.q) {
    const needle = facets.q.toLowerCase();
    filtered = filtered.filter(
      (row) =>
        row.id.toLowerCase().includes(needle) ||
        row.assetId.toLowerCase().includes(needle) ||
        row.assetName.toLowerCase().includes(needle)
    );
  }
  if (facets.from || facets.to) {
    filtered = filtered.filter((row) =>
      withinDateWindow(row.updatedAt, facets.from, facets.to)
    );
  }
  return filtered;
}

function toAuditSortedRows(
  events: AuditEventContract[]
): SortedRow<AuditEventContract>[] {
  return events.map((row) => ({
    row,
    sortKey: row.at,
    id: row.id,
  }));
}

function toAccessSortedRows(
  rows: AccessApplicationContract[]
): SortedRow<AccessApplicationContract>[] {
  return rows.map((row) => ({
    row,
    sortKey: row.updatedAt,
    id: row.id,
  }));
}

export function paginateAuditEvents(args: {
  events: AuditEventContract[];
  facets: AuditListFacetQuery;
  limit?: number;
  cursor?: string;
}): { data: AuditEventContract[]; meta: GovernanceListMeta } {
  const filtered = filterAuditEvents(args.events, args.facets);
  const limit = args.limit ?? GOVERNANCE_LIST_LIMIT_MAX;
  const slice = sliceCursorPage(toAuditSortedRows(filtered), {
    limit,
    cursor: args.cursor,
  });
  return {
    data: slice.page,
    meta: {
      nextCursor: slice.nextCursor,
      prevCursor: slice.prevCursor,
      hasMore: slice.hasMore,
      totalMatched: slice.totalMatched,
      appliedFilters: appliedFiltersFrom(args.facets),
    },
  };
}

export function paginateAccessApplications(args: {
  rows: AccessApplicationContract[];
  facets: AccessRequestListFacetQuery;
  limit?: number;
  cursor?: string;
}): { data: AccessApplicationContract[]; meta: GovernanceListMeta } {
  const filtered = filterAccessApplications(args.rows, args.facets);
  const limit = args.limit ?? GOVERNANCE_LIST_LIMIT_MAX;
  const slice = sliceCursorPage(toAccessSortedRows(filtered), {
    limit,
    cursor: args.cursor,
  });
  return {
    data: slice.page,
    meta: {
      nextCursor: slice.nextCursor,
      prevCursor: slice.prevCursor,
      hasMore: slice.hasMore,
      totalMatched: slice.totalMatched,
      appliedFilters: appliedFiltersFrom(args.facets),
    },
  };
}

export function clampGovernanceListLimit(raw: number | undefined): number {
  if (raw === undefined) return 20;
  if (!Number.isFinite(raw)) return GOVERNANCE_LIST_LIMIT_MIN;
  return Math.min(
    GOVERNANCE_LIST_LIMIT_MAX,
    Math.max(GOVERNANCE_LIST_LIMIT_MIN, Math.trunc(raw))
  );
}

export function isGovernanceListLimitInvalid(raw: string | null): boolean {
  if (raw === null || raw.trim() === "") return false;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return true;
  return (
    parsed < GOVERNANCE_LIST_LIMIT_MIN || parsed > GOVERNANCE_LIST_LIMIT_MAX
  );
}
