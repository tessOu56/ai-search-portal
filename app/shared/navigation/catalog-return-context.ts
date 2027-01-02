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
  intent: "catIntent",
} as const;

export type CatalogReturnContext = Pick<
  CatalogSearchUrlParams,
  "q" | "type" | "pack" | "scope" | "task" | "audience" | "intent"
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
  if (ctx.intent) sp.set(CATALOG_RETURN_QUERY_KEYS.intent, ctx.intent);
  return sp;
}

function parseReturnPage(pageRaw: string | null): number | undefined {
  const page = pageRaw ? Number.parseInt(pageRaw, 10) : undefined;
  return page && page > 1 ? page : undefined;
}

function parseReturnAudience(
  raw: string | null
): CatalogReturnContext["audience"] {
  return raw === "external-partners" ? "external-partners" : undefined;
}

function parseReturnIntent(raw: string | null): CatalogReturnContext["intent"] {
  return raw === "ai-fallback" || raw === "manual" ? raw : undefined;
}

export function readCatalogReturnContext(
  searchParams: URLSearchParams
): CatalogReturnContext | null {
  const raw = {
    q: searchParams.get(CATALOG_RETURN_QUERY_KEYS.q),
    type: searchParams.get(CATALOG_RETURN_QUERY_KEYS.type),
    scope: searchParams.get(CATALOG_RETURN_QUERY_KEYS.scope),
    pack: searchParams.get(CATALOG_RETURN_QUERY_KEYS.pack),
    page: searchParams.get(CATALOG_RETURN_QUERY_KEYS.page),
    task: searchParams.get(CATALOG_RETURN_QUERY_KEYS.task),
    audience: searchParams.get(CATALOG_RETURN_QUERY_KEYS.audience),
    intent: searchParams.get(CATALOG_RETURN_QUERY_KEYS.intent),
  };
  if (Object.values(raw).every((value) => !value)) return null;
  return {
    q: raw.q ?? undefined,
    type: raw.type ?? undefined,
    pack: raw.pack ?? undefined,
    scope: raw.scope === "public" ? "public" : undefined,
    page: parseReturnPage(raw.page),
    task: raw.task ?? undefined,
    audience: parseReturnAudience(raw.audience),
    intent: parseReturnIntent(raw.intent),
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
      intent: ctx.intent,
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
    intent: catalog.intent,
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
    intent: catalog.intent,
  });
  for (const [key, value] of returnSp.entries()) {
    sp.set(key, value);
  }
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}
