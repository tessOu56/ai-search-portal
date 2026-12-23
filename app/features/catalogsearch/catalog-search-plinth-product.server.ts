import type { PlinthProductMirrorContract } from "@ai-search-portal/contracts";

import type { Locale } from "~/shared/i18n";
import { getPlinthProductById } from "~/shared/services/plinth-products.server";
import { resolvePlinthStorefrontWorksUrl } from "~/shared/services/plinth-storefront-url.server";

import {
  buildStorefrontWorksUrl,
  DEFAULT_STOREFRONT_LOCALE_EN,
} from "../../../config/deployment-urls.mjs";
import type { CatalogApiRow } from "./catalog-search.types";

export type PlinthProductDeepLinkState =
  | {
      status: "resolved";
      productId: string;
      source?: string;
      product: PlinthProductMirrorContract;
    }
  | {
      status: "unsynced";
      productId: string;
      source?: string;
      storefrontWorksUrl: string;
    };

export function resolvePlinthProductDeepLink(
  packId: string,
  productId: string,
  options: { source?: string } = {}
): PlinthProductDeepLinkState {
  const product = getPlinthProductById(packId, productId);
  if (product) {
    return {
      status: "resolved",
      productId,
      source: options.source,
      product,
    };
  }
  return {
    status: "unsynced",
    productId,
    source: options.source,
    storefrontWorksUrl: buildStorefrontWorksUrl(
      DEFAULT_STOREFRONT_LOCALE_EN,
      productId
    ),
  };
}

export function localizedPlinthCopy(
  product: PlinthProductMirrorContract,
  locale: Locale
): { title: string; summary: string } {
  if (locale === "en") {
    return { title: product.titleEn, summary: product.summaryEn };
  }
  return { title: product.titleZh, summary: product.summaryZh };
}

export function mapPlinthProductToCatalogRow(
  packId: string,
  product: PlinthProductMirrorContract,
  locale: Locale = "zh-TW"
): CatalogApiRow {
  const copy = localizedPlinthCopy(product, locale);
  return {
    id: `plinth-${product.id}`,
    name: copy.title,
    description: copy.summary,
    itemType: "product",
    source: "plinth" as const,
    shopHref: resolvePlinthStorefrontWorksUrl(product),
    facets: {
      materials: product.materials,
      techniques: [],
      standards: product.standards,
      productTypes: [product.productType],
      auctionEligible: product.auctionEligible,
      classification: product.auctionEligible ? "auction" : "commerce",
    },
    classification: "public",
    updatedAt: product.updatedAt,
  };
}
