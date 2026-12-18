import type { GovernanceListMeta } from "@ai-search-portal/contracts";

export const GOVERNANCE_LIST_MODE_PARAM = "listMode";
export const GOVERNANCE_LIST_MODE_CURSOR = "cursor";

/** Keys owned by list filter / pagination toolbar (not sessionRole, highlight, etc.). */
export const GOVERNANCE_FILTER_PARAM_KEYS = [
  "limit",
  "cursor",
  "action",
  "status",
  "actor",
  "q",
  "from",
  "to",
  "pendingOnly",
  GOVERNANCE_LIST_MODE_PARAM,
] as const;

export function preserveGovernanceContextParams(
  source: URLSearchParams
): URLSearchParams {
  const next = new URLSearchParams();
  const sessionRole = source.get("sessionRole");
  if (sessionRole) {
    next.set("sessionRole", sessionRole);
  }
  const highlight = source.get("highlight");
  if (highlight) {
    next.set("highlight", highlight);
  }
  return next;
}

export function governancePaginationHref(
  pathname: string,
  searchParams: URLSearchParams,
  meta: GovernanceListMeta | undefined,
  direction: "next" | "prev"
): string | undefined {
  if (!meta) return undefined;
  const cursor = direction === "next" ? meta.nextCursor : meta.prevCursor;
  const params = preserveGovernanceContextParams(searchParams);
  params.set(GOVERNANCE_LIST_MODE_PARAM, GOVERNANCE_LIST_MODE_CURSOR);
  for (const key of GOVERNANCE_FILTER_PARAM_KEYS) {
    if (key === GOVERNANCE_LIST_MODE_PARAM || key === "cursor") continue;
    const value = searchParams.get(key);
    if (value) params.set(key, value);
  }
  if (direction === "prev" && !cursor) {
    params.delete("cursor");
    const q = params.toString();
    return q ? `${pathname}?${q}` : pathname;
  }
  if (!cursor) return undefined;
  params.set("cursor", cursor);
  const q = params.toString();
  return q ? `${pathname}?${q}` : pathname;
}

export function governanceResetFiltersHref(
  pathname: string,
  searchParams: URLSearchParams
): string {
  const params = preserveGovernanceContextParams(searchParams);
  params.set(GOVERNANCE_LIST_MODE_PARAM, GOVERNANCE_LIST_MODE_CURSOR);
  params.set("limit", searchParams.get("limit") ?? "20");
  const q = params.toString();
  return q ? `${pathname}?${q}` : pathname;
}

export function activeGovernanceFilterEntries(
  searchParams: URLSearchParams
): Array<{ key: string; label: string }> {
  const entries: Array<{ key: string; label: string }> = [];
  for (const key of [
    "q",
    "action",
    "status",
    "actor",
    "from",
    "to",
    "pendingOnly",
  ] as const) {
    const value = searchParams.get(key);
    if (value && value.trim() !== "") {
      entries.push({ key, label: `${key}=${value}` });
    }
  }
  return entries;
}
