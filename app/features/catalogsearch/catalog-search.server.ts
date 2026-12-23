import type {
  KnowledgeMaterial,
  KnowledgeProductType,
} from "@ai-search-portal/contracts";
import {
  DEFAULT_CONTEXT_PACK_ID,
  type NxPlaygroundEventLocale,
  type PortalAudience,
} from "@ai-search-portal/contracts";

import { traceCatalogStage } from "~/services/catalog-query-trace.server";
import { searchKnowledge } from "~/services/knowledge-search.server";
import {
  getMetadataAsset,
  listExactMetadataAssets,
  listMetadataAssets,
} from "~/services/metadata.server";
import type { Locale } from "~/shared/i18n";
import {
  buildMetadataDetailHrefFromCatalog,
  type CatalogSearchUrlParams,
} from "~/shared/navigation";
import {
  loadPackPlinthMirrorProvenance,
  resolveContentRoot,
} from "~/shared/services/context-pack-loader.server";
import {
  getPlinthProductById,
  searchPackPlinthProducts,
} from "~/shared/services/plinth-products.server";
import { resolvePlinthStorefrontWorksUrl } from "~/shared/services/plinth-storefront-url.server";
import { buildKnowledgeChunkHref } from "~/shared/utils/knowledge-deeplink";
import { localizedAssetName } from "~/shared/utils/localized-asset-name";

import { resolveCatalogAssetMatch } from "./catalog-asset-match";
import { resolvePortalAudienceHighlights } from "./catalog-portal-audience.server";
import {
  filterMetadataAssetsForPortalAudience,
  suppressNonPartnerCatalogRows,
} from "./catalog-portal-audience-filter";
import type {
  CatalogApiRow,
  CatalogSearchIntent,
  CatalogSearchViewModel,
} from "./catalog-search.types";
import { buildNxPlaygroundEventSourceViewModel } from "./catalog-search-nx-playground.server";
import {
  localizedPlinthCopy,
  mapPlinthProductToCatalogRow,
  resolvePlinthProductDeepLink,
} from "./catalog-search-plinth-product.server";
import { resolveEnterpriseCatalogState } from "./enterprise-catalog-state";

const PAGE_SIZE = 5;

const PLACEHOLDER_RESULTS: Omit<CatalogApiRow, "source">[] = [
  {
    id: "api-001",
    name: "GET /dictionary/search",
    description: "Catalog search endpoint (mock row)",
    itemType: "API",
  },
  {
    id: "api-002",
    name: "GET /maisy/short_chat_with_mindmap",
    description: "Maisy short chat (mock row)",
    itemType: "API",
  },
  {
    id: "api-003",
    name: "GET /datasets/public",
    description: "Public dataset listing (mock row)",
    itemType: "Dataset",
  },
];

export type CatalogSearchParams = {
  query?: string;
  type?: string;
  page?: number;
  packId?: string;
  intent?: CatalogSearchIntent;
  material?: string;
  standard?: string;
  productType?: string;
  auctionEligible?: boolean;
  facetWarning?: string;
  scopeClassifications?: readonly string[];
  /** Empty-query public browse from Plinth market / embed (show mirrored products). */
  plinthPublicBrowse?: boolean;
  scopePublic?: boolean;
  /** Canonical Plinth product id from `?productId=` (cross-site deep link). */
  productId?: string;
  plinthSource?: string;
  eventSource?: string;
  nxEventId?: string;
  nxEventLocale?: NxPlaygroundEventLocale;
  nxOfficialUrl?: string;
  portalAudience?: PortalAudience;
  journeyTask?: string;
  locale?: Locale;
};

function filterPlaceholderRows(
  query: string,
  typeFilter?: string
): CatalogApiRow[] {
  const q = query.trim().toLowerCase();
  let rows = PLACEHOLDER_RESULTS.map((row) => ({
    ...row,
    source: "catalog" as const,
  }));

  if (q.length > 0) {
    rows = rows.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q)
    );
  }
  if (typeFilter) {
    rows = rows.filter(
      (row) => row.itemType.toLowerCase() === typeFilter.toLowerCase()
    );
  }

  return rows;
}

function mapSearchPlinthProductsToRows(
  products: ReturnType<typeof searchPackPlinthProducts>,
  packId: string,
  locale: Locale
): CatalogApiRow[] {
  return products.map((product) => {
    const copy = localizedPlinthCopy(product, locale);
    return {
      id: `plinth-${product.id}`,
      name: copy.title,
      description: `${copy.summary} · ${product.price} ${product.currency} · mirrored from Plinth storefront`,
      itemType: "product",
      source: "plinth" as const,
      shopHref: resolvePlinthStorefrontWorksUrl(product),
      detailHref: `/metadata/ds-plinth-products-public?pack=${encodeURIComponent(packId)}`,
      facets: {
        materials: product.materials,
        techniques: [],
        standards: product.standards,
        productTypes: [product.productType],
        auctionEligible: product.auctionEligible,
        classification: product.auctionEligible ? "auction" : "commerce",
      },
      classification: "public",
    };
  });
}

function localizedKnowledgeCopy(
  chunk: ReturnType<typeof searchKnowledge>["data"][number],
  packId: string,
  locale: Locale
): { title: string; text: string } {
  if (!chunk.id.startsWith("plinth-")) {
    return { title: chunk.title, text: chunk.text };
  }
  const product = getPlinthProductById(
    packId,
    chunk.id.slice("plinth-".length)
  );
  if (!product) return { title: chunk.title, text: chunk.text };
  const copy = localizedPlinthCopy(product, locale);
  return {
    title: copy.title,
    text: `${copy.summary} (${copy.title}; ${product.price} ${product.currency}). Mirrored from Plinth storefront — ${product.storefrontUrlEn}`,
  };
}

function mapKnowledgeChunksToCatalogRows(
  chunks: ReturnType<typeof searchKnowledge>["data"],
  packId: string,
  intent: CatalogSearchIntent | undefined,
  locale: Locale
): CatalogApiRow[] {
  return chunks.map((chunk) => {
    const copy = localizedKnowledgeCopy(chunk, packId, locale);
    return {
      id: chunk.id,
      name: copy.title,
      description: copy.text,
      itemType: chunk.kind,
      source: "knowledge" as const,
      detailHref: buildKnowledgeChunkHref(
        {
          id: chunk.id,
          title: chunk.title,
          kind: chunk.kind,
          refs: chunk.refs,
          facets: chunk.facets,
        },
        packId,
        intent
      ),
      facets: {
        materials: chunk.facets.materials,
        techniques: chunk.facets.techniques,
        standards: chunk.facets.standards,
        productTypes: chunk.facets.productTypes,
        auctionEligible: chunk.facets.auctionEligible,
        classification: chunk.facets.classification,
      },
    };
  });
}

const DAILY_ORDERS_AGGREGATE_ID = "agg-daily-orders-summary";

function pinDailyOrdersAggregateFirst(
  rows: CatalogApiRow[],
  journeyTask: string | undefined,
  portalAudience: PortalAudience | undefined
): CatalogApiRow[] {
  if (journeyTask !== "daily-orders") return rows;
  if (portalAudience === "external-partners") return rows;
  const index = rows.findIndex((row) => row.id === DAILY_ORDERS_AGGREGATE_ID);
  if (index <= 0) return rows;
  const next = [...rows];
  const [aggregate] = next.splice(index, 1);
  if (!aggregate) return rows;
  next.unshift(aggregate);
  return next;
}

function samplePreviewForAsset(
  assetId: string,
  packId: string | undefined
): CatalogApiRow["samplePreview"] {
  const detail = getMetadataAsset(assetId, packId ?? undefined);
  const samples = detail?.aggregateCatalogProfile?.syntheticSamples;
  if (!samples?.length) return undefined;
  return samples.slice(0, 3).map((row) => ({
    label: row.label,
    paidOrderCount: row.paidOrderCount,
  }));
}

function mapMetadataAssetsToCatalogRows(
  assets: ReturnType<typeof listMetadataAssets>["data"],
  catalogLink: CatalogSearchUrlParams,
  packId: string | undefined,
  locale: Locale
): CatalogApiRow[] {
  return assets.map((asset) => ({
    id: asset.id,
    name: localizedAssetName(
      {
        name: asset.name,
        aggregateCatalogProfile: getMetadataAsset(asset.id, packId ?? undefined)
          ?.aggregateCatalogProfile,
      },
      locale
    ),
    description: asset.description,
    itemType: asset.assetType,
    source: "metadata" as const,
    detailHref: buildMetadataDetailHrefFromCatalog(asset.id, catalogLink),
    owner: asset.owner,
    classification: asset.classification,
    updatedAt: asset.updatedAt,
    samplePreview: samplePreviewForAsset(asset.id, packId),
  }));
}

function blankToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function hasActiveFacet(
  material?: string,
  standard?: string,
  productType?: string,
  auctionEligible?: boolean
): boolean {
  return (
    Boolean(material) ||
    Boolean(standard) ||
    Boolean(productType) ||
    Boolean(auctionEligible)
  );
}

function resolvePlaceholderCatalogRows(
  portalAudience: PortalAudience | undefined,
  trimmedQuery: string,
  typeFilter: string | undefined,
  material?: string,
  standard?: string,
  productType?: string,
  auctionEligible?: boolean
): CatalogApiRow[] {
  if (suppressNonPartnerCatalogRows(portalAudience)) return [];
  if (hasActiveFacet(material, standard, productType, auctionEligible)) {
    return [];
  }
  return filterPlaceholderRows(trimmedQuery, typeFilter);
}

function paginateRows<T>(
  rows: T[],
  page: number
): {
  results: T[];
  pagination: CatalogSearchViewModel["pagination"];
} {
  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * PAGE_SIZE;

  return {
    results: rows.slice(start, start + PAGE_SIZE),
    pagination: {
      page: safePage,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
    },
  };
}

const BASE_FILTERS: CatalogSearchViewModel["filters"] = [
  {
    id: "filter_type",
    label: "Type",
    options: [
      { value: "API", label: "API" },
      { value: "Dataset", label: "Dataset" },
      { value: "Table", label: "Table" },
      { value: "Dashboard", label: "Dashboard" },
    ],
  },
  {
    id: "access",
    label: "Access",
    options: [
      { value: "public", label: "Public" },
      { value: "restricted", label: "Restricted" },
    ],
  },
];

/** Server-only placeholder data until internal catalog adapters land. */
export function getCatalogSearchPlaceholder(
  query: string,
  params: CatalogSearchParams = {}
): CatalogSearchViewModel {
  const typeFilter = params.type?.trim();
  const page = Math.max(1, params.page ?? 1);
  const rows = filterPlaceholderRows(query, typeFilter);
  const { results, pagination } = paginateRows(rows, page);

  return {
    phase: "placeholder",
    query: query.trim(),
    intent: params.intent,
    activeType: typeFilter,
    filters: BASE_FILTERS,
    results,
    pagination,
    sourceCounts: {
      metadata: 0,
      catalog: rows.length,
      knowledge: 0,
    },
  };
}

function loadPackPlinthMatches(
  partnerOnly: boolean,
  packId: string,
  trimmedQuery: string,
  browseAllWhenEmpty: boolean
): ReturnType<typeof searchPackPlinthProducts> {
  if (partnerOnly) return [];
  return searchPackPlinthProducts(packId, trimmedQuery, {
    limit: 20,
    browseAllWhenEmpty,
  });
}

function catalogHybridPhase(
  knowledgeCount: number,
  metadataCount: number,
  plinthCount: number
): CatalogSearchViewModel["phase"] {
  return knowledgeCount + metadataCount + plinthCount > 0
    ? "hybrid"
    : "placeholder";
}

function catalogRelatedSuggestions(
  assetMatchStatus: string,
  plinthCount: number,
  metadataCount: number,
  knowledgeRows: CatalogApiRow[]
): CatalogApiRow[] {
  if (assetMatchStatus === "none" && plinthCount === 0 && metadataCount === 0) {
    return knowledgeRows.slice(0, 5);
  }
  return [];
}

function buildEnterpriseHybridCatalogViewModel(
  trimmedQuery: string,
  params: CatalogSearchParams,
  page: number,
  packId: string
): CatalogSearchViewModel {
  const typeFilter = params.type?.trim();
  const material = blankToUndefined(params.material);
  const standard = blankToUndefined(params.standard);
  const productType = blankToUndefined(params.productType);
  const auctionEligible = params.auctionEligible === true ? true : undefined;

  const traceBase = { packId, queryLength: trimmedQuery.length };
  const knowledgeResult = traceCatalogStage(
    "catalog.knowledge",
    traceBase,
    () =>
      searchKnowledge({
        q: trimmedQuery,
        packId,
        material: material as KnowledgeMaterial | undefined,
        standard,
        productType: productType as KnowledgeProductType | undefined,
        auctionEligible,
        limit: 20,
      })
  );

  const knowledgeRows = mapKnowledgeChunksToCatalogRows(
    knowledgeResult.data,
    packId,
    params.intent,
    params.locale ?? "zh-TW"
  );

  // Fetch the full in-scope match set before audience filtering. Paginating
  // first drops partner APIs (and previously mixed signed-in internal rows)
  // when the first metadata page is filled with non-partner assets.
  const metadataAll = traceCatalogStage("catalog.index", traceBase, () =>
    listMetadataAssets({
      q: trimmedQuery,
      type: typeFilter,
      page: 1,
      pageSize: 200,
      packId,
      scopeClassifications: params.scopeClassifications,
    })
  );
  const partnerOnly = suppressNonPartnerCatalogRows(params.portalAudience);
  const metadataResult = {
    ...metadataAll,
    data: filterMetadataAssetsForPortalAudience(
      metadataAll.data,
      params.portalAudience,
      packId
    ),
  };
  const assetMatch = resolveCatalogAssetMatch(
    trimmedQuery,
    metadataResult.data
  );

  const plinthMatches = traceCatalogStage("catalog.external", traceBase, () =>
    loadPackPlinthMatches(
      partnerOnly,
      packId,
      trimmedQuery,
      params.plinthPublicBrowse === true
    )
  );
  const plinthRows = mapSearchPlinthProductsToRows(
    plinthMatches,
    packId,
    params.locale ?? "zh-TW"
  );

  const catalogLinkBase: CatalogSearchUrlParams = {
    q: trimmedQuery,
    type: typeFilter,
    pack: packId,
    scope: params.scopePublic ? "public" : undefined,
    page,
    task: params.journeyTask,
    audience: params.portalAudience,
    intent: params.intent,
  };
  const metadataRows = mapMetadataAssetsToCatalogRows(
    metadataResult.data,
    catalogLinkBase,
    packId,
    params.locale ?? "zh-TW"
  );

  // When industry/commerce facets are active, prefer knowledge + matching metadata only.
  const catalogRows = resolvePlaceholderCatalogRows(
    params.portalAudience,
    trimmedQuery,
    typeFilter,
    material,
    standard,
    productType,
    auctionEligible
  );
  const combined = pinDailyOrdersAggregateFirst(
    [...plinthRows, ...metadataRows, ...catalogRows],
    params.journeyTask,
    params.portalAudience
  );
  const relatedSuggestions = catalogRelatedSuggestions(
    assetMatch.status,
    plinthRows.length,
    metadataRows.length,
    knowledgeRows
  );
  const { results, pagination } = paginateRows(combined, page);
  const phase = catalogHybridPhase(
    knowledgeRows.length,
    metadataRows.length,
    plinthRows.length
  );

  return {
    phase,
    query: trimmedQuery,
    intent: params.intent,
    activeType: typeFilter,
    activeMaterial: material,
    activeStandard: standard,
    activeProductType: productType,
    activeAuctionEligible: auctionEligible,
    facetWarning: params.facetWarning,
    industryFacets: {
      materials: knowledgeResult.facets.materials,
      standards: knowledgeResult.facets.standards,
      productTypes: knowledgeResult.facets.productTypes,
      auctionEligible: knowledgeResult.facets.auctionEligible,
    },
    filters: BASE_FILTERS,
    results,
    pagination,
    sourceCounts: {
      metadata: metadataRows.length,
      catalog: catalogRows.length,
      knowledge: knowledgeRows.length,
      plinth: plinthRows.length,
    },
    assetMatch,
    relatedSuggestions,
    knowledgeResults: knowledgeRows,
    scopeClassifications: params.scopeClassifications
      ? [...params.scopeClassifications]
      : undefined,
    packId,
    scopePublic: params.scopePublic,
    portalAudience: params.portalAudience,
    portalAudienceHighlights:
      params.portalAudience && params.packId
        ? resolvePortalAudienceHighlights(
            packId,
            params.portalAudience,
            trimmedQuery,
            params.journeyTask,
            typeFilter
          )
        : null,
  };
}

function visibleExactMetadataAssets(
  assets: ReturnType<typeof listExactMetadataAssets>,
  scopeClassifications: readonly string[] | undefined
) {
  if (!scopeClassifications?.length) return assets;
  const allowed = new Set(scopeClassifications);
  return assets.filter((row) => allowed.has(row.classification));
}

function buildExactMetadataCatalogViewModel(
  trimmedQuery: string,
  params: CatalogSearchParams,
  page: number,
  packId: string,
  exactAssets: ReturnType<typeof listExactMetadataAssets>
): CatalogSearchViewModel {
  const typeFilter = params.type?.trim();
  const assets = typeFilter
    ? exactAssets.filter(
        (row) => row.assetType.toLowerCase() === typeFilter.toLowerCase()
      )
    : exactAssets;
  const catalogLinkBase: CatalogSearchUrlParams = {
    q: trimmedQuery,
    type: typeFilter,
    pack: packId,
    scope: params.scopePublic ? "public" : undefined,
    page,
    task: params.journeyTask,
    audience: params.portalAudience,
    intent: params.intent,
  };
  const metadataRows = mapMetadataAssetsToCatalogRows(
    assets,
    catalogLinkBase,
    packId,
    params.locale ?? "zh-TW"
  );
  const { results, pagination } = paginateRows(metadataRows, page);
  return {
    phase: metadataRows.length > 0 ? "hybrid" : "placeholder",
    query: trimmedQuery,
    intent: params.intent,
    activeType: typeFilter,
    filters: BASE_FILTERS,
    results,
    pagination,
    sourceCounts: {
      metadata: metadataRows.length,
      catalog: 0,
      knowledge: 0,
    },
    assetMatch: {
      status: "exact",
      exactAssetId: metadataRows[0]?.id ?? null,
    },
    relatedSuggestions: [],
    knowledgeResults: [],
    scopeClassifications: params.scopeClassifications
      ? [...params.scopeClassifications]
      : undefined,
    packId,
    scopePublic: params.scopePublic,
    portalAudience: params.portalAudience,
  };
}

/**
 * Hybrid catalog view — knowledge chunks + metadata assets + placeholder rows.
 */
export function getCatalogSearchViewModel(
  query: string,
  params: CatalogSearchParams = {}
): CatalogSearchViewModel {
  const trimmedQuery = query.trim();
  const page = Math.max(1, params.page ?? 1);
  const packId = params.packId ?? DEFAULT_CONTEXT_PACK_ID;

  if (params.plinthSource === "nx-playground" && params.eventSource?.trim()) {
    return buildNxPlaygroundEventSourceViewModel({
      ...params,
      query: trimmedQuery,
      packId,
      page,
    });
  }

  if (params.productId?.trim()) {
    return getPlinthPublicCatalogSearchViewModel(trimmedQuery, {
      ...params,
      scopePublic: true,
      page,
      packId,
    });
  }

  const exactAssets = listExactMetadataAssets(trimmedQuery, packId);
  if (exactAssets.length > 0) {
    // Out-of-scope exact hits must not fall through to MiniSearch (GET /api/v2
    // token-OR extras). Empty structured results let enterprise state surface
    // access_restricted / product_scope instead of leaking the live row.
    return buildExactMetadataCatalogViewModel(
      trimmedQuery,
      params,
      page,
      packId,
      visibleExactMetadataAssets(exactAssets, params.scopeClassifications)
    );
  }

  if (params.scopePublic) {
    return getPlinthPublicCatalogSearchViewModel(trimmedQuery, {
      ...params,
      page,
      packId,
    });
  }

  return traceCatalogStage(
    "catalog.search",
    { packId, queryLength: trimmedQuery.length },
    () =>
      buildEnterpriseHybridCatalogViewModel(trimmedQuery, params, page, packId)
  );
}

export function withEnterpriseCatalogState(
  model: CatalogSearchViewModel,
  ctx: {
    packId: string;
    scopeClassifications: readonly string[];
  }
): CatalogSearchViewModel {
  const enterpriseCatalogState = resolveEnterpriseCatalogState({
    model,
    packId: ctx.packId,
    scopeClassifications: ctx.scopeClassifications as (
      "public" | "internal" | "PII" | "confidential"
    )[],
  });
  return { ...model, enterpriseCatalogState };
}

function mapPlinthProductsToRows(
  packId: string,
  trimmedQuery: string,
  params: CatalogSearchParams
): CatalogApiRow[] {
  const plinthMatches = searchPackPlinthProducts(packId, trimmedQuery, {
    limit: 20,
    browseAllWhenEmpty: params.plinthPublicBrowse === true,
  });
  return plinthMatches.map((product) =>
    mapPlinthProductToCatalogRow(packId, product, params.locale ?? "zh-TW")
  );
}

function getPlinthPublicCatalogSearchViewModel(
  trimmedQuery: string,
  params: CatalogSearchParams & { page: number; packId: string }
): CatalogSearchViewModel {
  const productId = params.productId?.trim();
  let plinthRows: CatalogApiRow[];
  let plinthProductDeepLink: CatalogSearchViewModel["plinthProductDeepLink"];

  if (productId) {
    const deepLink = resolvePlinthProductDeepLink(params.packId, productId, {
      source: params.plinthSource,
    });
    if (deepLink.status === "resolved") {
      plinthRows = [
        mapPlinthProductToCatalogRow(
          params.packId,
          deepLink.product,
          params.locale ?? "zh-TW"
        ),
      ];
      plinthProductDeepLink = {
        productId: deepLink.productId,
        source: deepLink.source,
        status: "resolved",
        storefrontWorksUrl: resolvePlinthStorefrontWorksUrl(deepLink.product),
      };
    } else {
      plinthRows = [];
      plinthProductDeepLink = {
        productId: deepLink.productId,
        source: deepLink.source,
        status: "unsynced",
        storefrontWorksUrl: deepLink.storefrontWorksUrl,
      };
    }
  } else {
    plinthRows = mapPlinthProductsToRows(params.packId, trimmedQuery, params);
  }
  const contentRoot = resolveContentRoot();
  const plinthMirrorProvenance =
    loadPackPlinthMirrorProvenance(params.packId, contentRoot) ?? undefined;
  const { results, pagination } = paginateRows(plinthRows, params.page);
  const phase = plinthRows.length > 0 ? "hybrid" : "placeholder";

  return {
    phase,
    query: trimmedQuery,
    intent: params.intent,
    activeType: undefined,
    activeMaterial: undefined,
    activeStandard: undefined,
    activeProductType: undefined,
    activeAuctionEligible: undefined,
    facetWarning: undefined,
    filters: [],
    results,
    pagination,
    sourceCounts: {
      metadata: 0,
      catalog: 0,
      knowledge: 0,
      plinth: plinthRows.length,
    },
    assetMatch: { status: "none", exactAssetId: null },
    relatedSuggestions: [],
    knowledgeResults: [],
    scopeClassifications: params.scopeClassifications
      ? [...params.scopeClassifications]
      : undefined,
    packId: params.packId,
    scopePublic: true,
    plinthMirrorProvenance,
    plinthProductDeepLink,
  };
}
