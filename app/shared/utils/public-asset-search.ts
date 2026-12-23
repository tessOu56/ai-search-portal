import MiniSearch from "minisearch";

/** Public catalog fields only — owners, columns, and credentials stay out of the index. */
export type PublicSearchAsset = {
  id: string;
  name: string;
  description: string;
  fqn?: string;
  tags: readonly string[];
};

export const PUBLIC_ASSET_SEARCH_SCORE_FLOOR = 10;

const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "not",
  "to",
  "of",
  "for",
  "in",
  "on",
  "is",
  "are",
  "i",
  "my",
  "me",
  "do",
  "with",
  "at",
  "by",
  "from",
  "this",
  "that",
]);

/** Search aliases for mixed Chinese / English daily-order questions. */
const PUBLIC_ASSET_ALIASES: Record<string, readonly string[]> = {
  "agg-daily-orders-summary": [
    "每日訂單",
    "每日訂單摘要",
    "每日訂單報表",
    "daily orders",
    "daily order report",
    "daily orders report",
  ],
  "mv-daily-orders": ["每日訂單", "daily orders"],
};

function isPathChar(char: string): boolean {
  return (
    (char >= "a" && char <= "z") ||
    (char >= "0" && char <= "9") ||
    char === "_" ||
    char === "/"
  );
}

function collectSlashPathTokens(lower: string): string[] {
  const tokens: string[] = [];
  let current = "";
  const flush = () => {
    if (current.includes("/")) tokens.push(current);
    current = "";
  };
  for (const char of lower) {
    if (isPathChar(char)) current += char;
    else flush();
  }
  flush();
  return tokens;
}

function collectWordTokens(lower: string): string[] {
  return (lower.match(/[a-z0-9_]+/g) ?? []).filter(
    (word) => word.length >= 2 && !STOPWORDS.has(word)
  );
}

function collectCjkNgrams(lower: string): string[] {
  const tokens: string[] = [];
  const runs = lower
    .replace(/[^\u4e00-\u9fff]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  for (const run of runs) {
    if (run.length === 1) tokens.push(run);
    for (let size = 2; size <= 4 && size <= run.length; size += 1) {
      for (let index = 0; index + size <= run.length; index += 1) {
        tokens.push(run.slice(index, index + size));
      }
    }
    if (run.length > 1) tokens.push(run);
  }
  return tokens;
}

export function tokenizePublicAssetText(text: string): string[] {
  const lower = text.toLowerCase();
  return [
    ...collectSlashPathTokens(lower),
    ...collectWordTokens(lower),
    ...collectCjkNgrams(lower),
  ];
}

export function publicAssetHaystack(
  row: PublicSearchAsset,
  includeId: boolean
): string {
  const tags = row.tags.join(" ");
  const body = `${row.name} ${row.description} ${row.fqn ?? ""} ${tags}`;
  return includeId ? `${row.id} ${body}` : body;
}

type IndexedAsset = {
  id: string;
  name: string;
  description: string;
  fqn: string;
  tags: string;
  aliases: string;
};

function indexDocument(row: PublicSearchAsset): IndexedAsset {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    fqn: row.fqn ?? "",
    tags: row.tags.join(" "),
    aliases: (PUBLIC_ASSET_ALIASES[row.id] ?? []).join(" "),
  };
}

function rankPublicAssets<T extends PublicSearchAsset>(
  rows: readonly T[],
  query: string
): T[] {
  if (rows.length === 0) return [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const miniSearch = new MiniSearch<IndexedAsset>({
    fields: ["id", "name", "description", "fqn", "tags", "aliases"],
    storeFields: ["id"],
    tokenize: tokenizePublicAssetText,
    searchOptions: {
      boost: { name: 3, aliases: 4, tags: 2, id: 2 },
      combineWith: "OR",
    },
  });
  miniSearch.addAll(rows.map(indexDocument));
  return miniSearch
    .search(query)
    .filter((hit) => hit.score >= PUBLIC_ASSET_SEARCH_SCORE_FLOOR)
    .map((hit) => byId.get(String(hit.id)))
    .filter((row): row is T => row != null);
}

function isExactPublicAssetMatch(
  row: PublicSearchAsset,
  needle: string
): boolean {
  return (
    row.id.toLowerCase() === needle ||
    row.name.toLowerCase() === needle ||
    (row.fqn?.toLowerCase() ?? "") === needle
  );
}

export function findExactPublicAssetMatches<T extends PublicSearchAsset>(
  rows: readonly T[],
  query: string
): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return rows.filter((row) => isExactPublicAssetMatch(row, needle));
}

/**
 * Keep existing substring hits in file order, then append MiniSearch hits
 * that clear the score floor. Exact id/name/fqn matches short-circuit so
 * unrelated token-OR hits (api/v2 fragments) are not recommended as results.
 * When substring finds nothing, return MiniSearch order.
 */
export function matchPublicAssets<T extends PublicSearchAsset>(
  rows: readonly T[],
  query: string,
  options: { includeId: boolean }
): T[] {
  const trimmed = query.trim();
  if (!trimmed) return [...rows];
  const needle = trimmed.toLowerCase();
  const exactHits = rows.filter((row) => isExactPublicAssetMatch(row, needle));
  if (exactHits.length > 0) return exactHits;
  const substringHits = rows.filter((row) =>
    publicAssetHaystack(row, options.includeId).toLowerCase().includes(needle)
  );
  const ranked = rankPublicAssets(rows, trimmed);
  if (substringHits.length === 0) return ranked;
  if (needle.includes("/")) return substringHits;
  const seen = new Set(substringHits.map((row) => row.id));
  const extras = ranked.filter((row) => !seen.has(row.id));
  return [...substringHits, ...extras];
}

export function comparePublicAssetSearch(
  rows: readonly PublicSearchAsset[],
  query: string
): {
  substringIds: string[];
  miniSearchIds: string[];
  hybridIds: string[];
} {
  const needle = query.trim().toLowerCase();
  const substringIds = rows
    .filter((row) =>
      publicAssetHaystack(row, false).toLowerCase().includes(needle)
    )
    .map((row) => row.id);
  return {
    substringIds,
    miniSearchIds: rankPublicAssets(rows, query).map((row) => row.id),
    hybridIds: matchPublicAssets(rows, query, { includeId: false }).map(
      (row) => row.id
    ),
  };
}
