import type { CatalogSearchUrlParams } from "./catalog-search-url";
import { buildCatalogSearchUrl } from "./catalog-search-url";

/** Query keys that preserve catalog state when opening metadata detail. */
export const CATALOG_RETURN_QUERY_KEYS = {
  q: "catQ",
  type: "catType",
  scope: "catScope",
  pack: "catPack",
  page: "catPage",
  task: "catTask",
  audience: "catAudience",
} as const;

export type CatalogReturnContext = Pick<
  CatalogSearchUrlParams,
  "q" | "type" | "pack" | "scope" | "task" | "audience"
> & { page?: number };

export function catalogReturnContextToSearchParams(
  ctx: CatalogReturnContext
): URLSearchParams {
  const sp = new URLSearchParams();
  if (ctx.q) sp.set(CATALOG_RETURN_QUERY_KEYS.q, ctx.q);
  if (ctx.type) sp.set(CATALOG_RETURN_QUERY_KEYS.type, ctx.type);
  if (ctx.scope === "public") {
    sp.set(CATALOG_RETURN_QUERY_KEYS.scope, "public");
  }
  if (ctx.pack) sp.set(CATALOG_RETURN_QUERY_KEYS.pack, ctx.pack);
  if (ctx.page !== undefined && ctx.page > 1) {
    sp.set(CATALOG_RETURN_QUERY_KEYS.page, String(ctx.page));
  }
  if (ctx.task) sp.set(CATALOG_RETURN_QUERY_KEYS.task, ctx.task);
  if (ctx.audience && ctx.audience !== "internal-ops") {
    sp.set(CATALOG_RETURN_QUERY_KEYS.audience, ctx.audience);
  }
  return sp;
}

function parseReturnPage(pageRaw: string | null): number | undefined {
  const page = pageRaw ? Number.parseInt(pageRaw, 10) : undefined;
  return page && page > 1 ? page : undefined;
}

export function readCatalogReturnContext(
  searchParams: URLSearchParams
): CatalogReturnContext | null {
  const q = searchParams.get(CATALOG_RETURN_QUERY_KEYS.q);
  const type = searchParams.get(CATALOG_RETURN_QUERY_KEYS.type);
  const scopeRaw = searchParams.get(CATALOG_RETURN_QUERY_KEYS.scope);
  const pack = searchParams.get(CATALOG_RETURN_QUERY_KEYS.pack);
  const pageRaw = searchParams.get(CATALOG_RETURN_QUERY_KEYS.page);
  const task = searchParams.get(CATALOG_RETURN_QUERY_KEYS.task);
  const audienceRaw = searchParams.get(CATALOG_RETURN_QUERY_KEYS.audience);
  if (!q && !type && !scopeRaw && !pack && !pageRaw && !task && !audienceRaw) {
    return null;
  }
  const audience =
    audienceRaw === "external-partners"
      ? ("external-partners" as const)
      : undefined;
  return {
    q: q ?? undefined,
    type: type ?? undefined,
    pack: pack ?? undefined,
    scope: scopeRaw === "public" ? "public" : undefined,
    page: parseReturnPage(pageRaw),
    task: task ?? undefined,
    audience,
  };
}

export function buildReturnToCatalogHref(
  searchParams: URLSearchParams,
  fallbackPack?: string
): string {
  const ctx = readCatalogReturnContext(searchParams);
  if (ctx) {
    return buildCatalogSearchUrl({
      q: ctx.q,
      type: ctx.type,
      pack: ctx.pack ?? fallbackPack,
      scope: ctx.scope,
      page: ctx.page,
      task: ctx.task,
      audience: ctx.audience,
    });
  }
  if (fallbackPack) {
    return buildCatalogSearchUrl({ pack: fallbackPack });
  }
  return buildCatalogSearchUrl();
}

export function appendCatalogReturnToMetadataHref(
  metadataPath: string,
  catalog: CatalogSearchUrlParams
): string {
  const [path, existingQs] = metadataPath.split("?");
  const sp = new URLSearchParams(existingQs ?? "");
  const returnSp = catalogReturnContextToSearchParams({
    q: catalog.q,
    type: catalog.type,
    pack: catalog.pack,
    scope: catalog.scope,
    page: catalog.page,
    task: catalog.task,
    audience: catalog.audience,
  });
  for (const [key, value] of returnSp.entries()) {
    sp.set(key, value);
  }
  const qs = sp.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Build detail links from catalog rows with pack + search state preserved. */
export function buildMetadataDetailHrefFromCatalog(
  assetId: string,
  catalog: CatalogSearchUrlParams
): string {
  const base = `/metadata/${encodeURIComponent(assetId)}`;
  const sp = new URLSearchParams();
  if (catalog.pack) sp.set("pack", catalog.pack);
  const returnSp = catalogReturnContextToSearchParams({
    q: catalog.q,
    type: catalog.type,
    pack: catalog.pack,
    scope: catalog.scope,
    page: catalog.page,
    task: catalog.task,
    audience: catalog.audience,
  });
  for (const [key, value] of returnSp.entries()) {
    sp.set(key, value);
  }
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}
