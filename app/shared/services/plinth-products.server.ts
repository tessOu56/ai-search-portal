/**
 * Public Plinth storefront product mirror — keyword search for catalog + RAG.
 */

import {
  normalizeIndustryStandard,
  type PlinthProductMirrorContract,
  standardsMatch,
} from "@ai-search-portal/contracts";

import {
  loadPackPlinthProducts,
  resolveContentRoot,
} from "~/shared/services/context-pack-loader.server";

import {
  PLINTH_MARKETPLACE_SEARCH_QUERY,
  PLINTH_SHOP_CATALOG_QUERY,
} from "../../../config/plinth-storefront.mjs";

export { PLINTH_SHOP_CATALOG_QUERY };

const PLINTH_CATALOG_ALIASES = new Set(
  [PLINTH_SHOP_CATALOG_QUERY, PLINTH_MARKETPLACE_SEARCH_QUERY].map((q) =>
    q.toLowerCase()
  )
);

const SHOP_CATALOG_PATTERN =
  /plinth\s+(shop|storefront)\s+catalog|^shop\s+catalog$/i;

function productHaystack(product: PlinthProductMirrorContract): string {
  const ringAliases =
    product.slug.includes("ring") ||
    product.titleEn.toLowerCase().includes("ring") ||
    product.titleZh.includes("戒")
      ? ["ring", "戒指", "銀戒"]
      : [];
  return [
    product.id,
    product.slug,
    product.titleZh,
    product.titleEn,
    product.summaryZh,
    product.summaryEn,
    product.category,
    product.productType,
    ...product.materials,
    ...product.standards,
    product.availability,
    product.auctionStatus,
    ...ringAliases,
    "plinth",
    "storefront",
    "metalcraft shop catalog",
    "925 silver",
    "sterling silver",
    "銀",
    "純銀",
  ]
    .join(" ")
    .toLowerCase();
}

function matchesCjkPhrase(
  query: string,
  product: PlinthProductMirrorContract
): boolean {
  if (!/[\u3400-\u9fff]/.test(query)) return false;
  const q = query.trim();
  if (!q) return false;
  return [
    product.titleZh,
    product.summaryZh,
    product.titleEn,
    product.summaryEn,
  ]
    .filter(Boolean)
    .some((field) => field.includes(q));
}

function queryTokens(q: string): string[] {
  return q
    .trim()
    .toLowerCase()
    .split(/[\s,，/]+/)
    .filter((t) => t.length > 0);
}

function sterlingQueryBoost(
  query: string,
  product: PlinthProductMirrorContract
): number {
  if (/925|sterling|銀/.test(query) && product.standards.includes("925")) {
    return 4;
  }
  return 0;
}

function fallbackPhraseBoost(
  query: string,
  product: PlinthProductMirrorContract,
  score: number
): number {
  if (score > 0) return 0;
  if (matchesCjkPhrase(query, product)) return 10;
  const q = query.trim().toLowerCase();
  if (
    q === "ring" &&
    (product.slug.includes("ring") ||
      product.titleEn.toLowerCase().includes("ring"))
  ) {
    return 8;
  }
  return 0;
}

function scoreProduct(
  query: string,
  tokens: string[],
  product: PlinthProductMirrorContract
): number {
  if (isPlinthShopCatalogQuery(query)) return 1;
  const hay = productHaystack(product);
  let score = 0;
  for (const t of tokens) {
    if (hay.includes(t)) score += t.length >= 3 ? 3 : 1;
    const std = normalizeIndustryStandard(t);
    if (std && standardsMatch(product.standards, std)) score += 5;
  }
  score += sterlingQueryBoost(query, product);
  score += fallbackPhraseBoost(query, product, score);
  return score;
}

export function isPlinthShopCatalogQuery(query: string): boolean {
  const trimmed = query.trim();
  if (PLINTH_CATALOG_ALIASES.has(trimmed.toLowerCase())) return true;
  return SHOP_CATALOG_PATTERN.test(trimmed);
}

export function searchPackPlinthProducts(
  packId: string,
  query: string,
  options: {
    limit?: number;
    contentRoot?: string;
    /** When true, empty query returns the full public mirror (Plinth market entry). */
    browseAllWhenEmpty?: boolean;
  } = {}
): PlinthProductMirrorContract[] {
  const products = loadPackPlinthProducts(
    packId,
    options.contentRoot ?? resolveContentRoot()
  );
  const q = query.trim();
  const limit = options.limit ?? 20;
  if (!q) {
    if (options.browseAllWhenEmpty) {
      return products.slice(0, limit);
    }
    return [];
  }
  if (isPlinthShopCatalogQuery(q)) {
    return products.slice(0, limit);
  }
  const tokens = queryTokens(q);
  const scored = products
    .map((product) => ({
      product,
      score: scoreProduct(q, tokens, product),
    }))
    .filter((s) => s.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.product.id.localeCompare(b.product.id);
    });
  return scored.slice(0, limit).map((s) => s.product);
}

export function getPlinthProductById(
  packId: string,
  productId: string,
  contentRoot = resolveContentRoot()
): PlinthProductMirrorContract | null {
  return (
    loadPackPlinthProducts(packId, contentRoot).find(
      (p) => p.id === productId
    ) ?? null
  );
}
