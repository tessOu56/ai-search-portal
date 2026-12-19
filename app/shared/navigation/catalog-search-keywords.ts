import { DEFAULT_CONTEXT_PACK_ID } from "@ai-search-portal/contracts";

const DAILY_ORDERS_JOURNEY_TASK = "daily-orders";

/**
 * Extract catalog search keywords from a natural-language query.
 * Used for AI fallback and manual takeover links so guests land on matchable terms.
 */
export function extractCatalogKeywords(query: string): string {
  const q = query.toLowerCase();
  if (/\borders\b|訂單|昨日.*訂單|訂單數/.test(q)) return "orders";
  if (/pii|個資|敏感/.test(q)) return "PII";
  if (/customer_profile|顧客|客戶/.test(q)) return "customer_profile";
  if (/lineage|血緣|上游/.test(q)) return "lineage";
  if (/api/i.test(q) && /dataset/i.test(q)) return "API";
  const words = query
    .replace(/[?？。，,!！]/g, "")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 2 &&
        !/^(the|and|or|is|are|what|how|find|get|show|related|to|about|a|an|in|on|for|with)$/i.test(
          w
        )
    );
  return words.slice(0, 2).join(" ") || query.trim();
}

export type CatalogFallbackContext = {
  q: string;
  pack?: string;
  task?: string;
};

/** Resolve `q`, `pack`, and `task` for AI/manual catalog takeover from a chat query. */
export function resolveCatalogFallbackFromQuery(args: {
  query: string;
  packId?: string;
  journeyTask?: string;
}): CatalogFallbackContext {
  const trimmed = args.query.trim();
  const q = extractCatalogKeywords(trimmed);
  const ordersIntent = /\borders\b|訂單/.test(trimmed.toLowerCase());
  return {
    q,
    pack: args.packId ?? (ordersIntent ? DEFAULT_CONTEXT_PACK_ID : undefined),
    task:
      args.journeyTask ??
      (ordersIntent ? DAILY_ORDERS_JOURNEY_TASK : undefined),
  };
}
