import type { PlinthProductMirrorContract } from "@ai-search-portal/contracts";

import {
  buildStorefrontShopUrl,
  buildStorefrontWorksUrl,
  DEFAULT_STOREFRONT_LOCALE_EN,
  DEFAULT_STOREFRONT_LOCALE_ZH_TW,
} from "../../../config/deployment-urls.mjs";

export function resolvePlinthStorefrontWorksUrl(
  product: PlinthProductMirrorContract,
  locale:
    | typeof DEFAULT_STOREFRONT_LOCALE_EN
    | typeof DEFAULT_STOREFRONT_LOCALE_ZH_TW = DEFAULT_STOREFRONT_LOCALE_EN
): string {
  return buildStorefrontWorksUrl(locale, product.id);
}

export function resolvePlinthStorefrontShopUrl(
  locale:
    | typeof DEFAULT_STOREFRONT_LOCALE_EN
    | typeof DEFAULT_STOREFRONT_LOCALE_ZH_TW = DEFAULT_STOREFRONT_LOCALE_EN
): string {
  return buildStorefrontShopUrl(locale);
}
