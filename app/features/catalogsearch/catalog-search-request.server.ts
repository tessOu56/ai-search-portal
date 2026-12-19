import type { CatalogSearchIntent } from "./catalog-search.types";

export type CatalogSearchRequestParams = {
  query: string;
  type?: string;
  page: number;
  intent?: CatalogSearchIntent;
  productId?: string;
  plinthSource?: string;
};

/** Shared URL → loader params for /catalog-search, /en/search, and embed.search. */
export function parseCatalogSearchRequest(
  searchParams: URLSearchParams
): CatalogSearchRequestParams {
  const query = searchParams.get("q") ?? "";
  const type = searchParams.get("type") ?? undefined;
  const page = Number(searchParams.get("page") ?? "1");
  const intentParam = searchParams.get("intent");
  const intent: CatalogSearchIntent | undefined =
    intentParam === "ai-fallback" || intentParam === "manual"
      ? intentParam
      : undefined;
  const productIdRaw = searchParams.get("productId")?.trim();
  const productId = productIdRaw ? productIdRaw : undefined;
  const plinthSourceRaw = searchParams.get("source")?.trim();
  const plinthSource = plinthSourceRaw ? plinthSourceRaw : undefined;
  return {
    query,
    type,
    page: Number.isFinite(page) ? page : 1,
    intent,
    productId,
    plinthSource,
  };
}
