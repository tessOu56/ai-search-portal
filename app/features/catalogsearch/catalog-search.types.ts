import type {
  NxPlaygroundEventCollectorContract,
  NxPlaygroundEventSourcesProvenance,
  PlinthProductsProvenance,
  PortalAudience,
} from "@ai-search-portal/contracts";

import type { PortalAudienceHighlights } from "./catalog-portal-audience.server";
import type { CatalogSearchExecutionState } from "./catalog-search-execution";
import type { EnterpriseCatalogState } from "./enterprise-catalog-state";

/** Placeholder types — align with the internal reference catalog when porting. */

export type CatalogSearchFilter = {
  id: string;
  label: string;
  options: { value: string; label: string }[];
};

export type CatalogSearchPhase = "placeholder" | "hybrid";

export type CatalogResultSource =
  "catalog" | "metadata" | "knowledge" | "plinth";

export type CatalogRowFacets = {
  materials: string[];
  techniques: string[];
  standards: string[];
  productTypes?: string[];
  auctionEligible?: boolean;
  classification?: string;
};

export type CatalogApiRow = {
  id: string;
  name: string;
  description: string;
  itemType: string;
  source: CatalogResultSource;
  /** Present for metadata-backed / knowledge rows — deep link. */
  detailHref?: string;
  /** External Plinth storefront product page (mirrored public commerce). */
  shopHref?: string;
  /** Industry facets — mainly on knowledge rows. */
  facets?: CatalogRowFacets;
  owner?: string;
  classification?: string;
  updatedAt?: string;
  /** Labelled synthetic rows for the first-screen catalog plate. */
  samplePreview?: Array<{ label: string; paidOrderCount: number }>;
};

export type CatalogSearchIntent = "ai-fallback" | "manual";

export type CatalogAssetMatchStatus = "exact" | "partial" | "none";

export type CatalogSearchViewModel = {
  phase: CatalogSearchPhase;
  query: string;
  /** How the user arrived — preserved for UX continuity from AI fallback. */
  intent?: CatalogSearchIntent;
  filters: CatalogSearchFilter[];
  results: CatalogApiRow[];
  /** Active filter from query string (mock). */
  activeType?: string;
  /** Industry facet filters (knowledge corpus). */
  activeMaterial?: string;
  activeStandard?: string;
  activeProductType?: string;
  activeAuctionEligible?: boolean;
  /** When URL facet values were invalid and cleared. */
  facetWarning?: string;
  /** Available industry facet values from current knowledge slice. */
  industryFacets?: {
    materials: string[];
    standards: string[];
    productTypes: string[];
    auctionEligible: boolean;
  };
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  /** Breakdown when phase is hybrid. */
  sourceCounts?: {
    metadata: number;
    catalog: number;
    knowledge: number;
    plinth?: number;
  };
  assetMatch?: {
    status: CatalogAssetMatchStatus;
    exactAssetId: string | null;
  };
  /** Knowledge/doc suggestions — not counted as catalog grounding evidence. */
  relatedSuggestions?: CatalogApiRow[];
  /** Knowledge rows for the active query/facets (separate from paginated asset results). */
  knowledgeResults?: CatalogApiRow[];
  scopeClassifications?: string[];
  packId?: string;
  /** When `scope=public` was set on the URL (embed / Plinth deep links). */
  scopePublic?: boolean;
  /** Provenance for the mirrored Plinth product index (scope=public / metalcraft pack). */
  plinthMirrorProvenance?: PlinthProductsProvenance;
  /** Guided journey marker from `?task=` (e.g. daily-orders). */
  journeyTask?: string;
  /** Loader-only execution state (`?catalogExec=`) separate from primary verdict. */
  catalogExecution?: CatalogSearchExecutionState | null;
  /** Canonical `?productId=` deep link from Plinth (resolved or unsynced). */
  plinthProductDeepLink?: {
    productId: string;
    source?: string;
    status: "resolved" | "unsynced";
    storefrontWorksUrl?: string;
  };
  /** Primary enterprise catalog outcome when structured assets are absent. */
  enterpriseCatalogState?: EnterpriseCatalogState | null;
  /** nx-playground `?source=nx-playground&eventSource=` provenance shortcut. */
  nxPlaygroundEventSource?:
    | {
        status: "resolved";
        collector: NxPlaygroundEventCollectorContract;
        eventPortalUrl: string;
        officialLink: {
          href: string;
          kind: "exhibition" | "venue";
        };
        provenance: NxPlaygroundEventSourcesProvenance;
      }
    | {
        status: "unknown";
        collectorId: string;
        eventPortalUrl: string;
        officialLink: {
          href: string;
          kind: "exhibition" | "venue";
        };
        provenance: NxPlaygroundEventSourcesProvenance;
      };
  /** metalcraft-studio portal entry audience highlights. */
  portalAudience?: PortalAudience;
  portalAudienceHighlights?: PortalAudienceHighlights | null;
};
