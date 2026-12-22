import type { Locale } from "~/shared/i18n";

type NamedAsset = {
  name: string;
  aggregateCatalogProfile?: {
    displayNameZh: string;
    displayNameEn: string;
  } | null;
};

/** Visitor-facing asset title. Search still matches the stored canonical name. */
export function localizedAssetName(asset: NamedAsset, locale: Locale): string {
  const profile = asset.aggregateCatalogProfile;
  if (!profile) return asset.name;
  return locale === "en" ? profile.displayNameEn : profile.displayNameZh;
}
