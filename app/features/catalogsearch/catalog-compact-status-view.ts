import type { CatalogTransparencyContext } from "~/shared/governance/catalog-transparency";
import { resolveQueryScope } from "~/shared/governance/query-scope";

import { METALCRAFT_PACK_ID } from "./catalog-journey";
import type { CatalogSearchViewModel } from "./catalog-search.types";

type Translate = (key: string) => string;

export function buildCatalogCompactStatusView(
  model: CatalogSearchViewModel,
  transparency: CatalogTransparencyContext | undefined,
  t: Translate
) {
  const context =
    transparency ??
    ({
      mode: model.scopePublic ? "anonymous" : "signed_in",
      authRole: null,
      opaRole: null,
      agentDataPlane: "offline_pack",
    } satisfies CatalogTransparencyContext);

  const principal =
    context.mode === "signed_in" && context.authRole && context.opaRole
      ? {
          id: "session",
          authRole: context.authRole,
          opaRole: context.opaRole as "analyst" | "data_admin" | "engineer",
        }
      : null;
  const scopeView = resolveQueryScope(principal, t);
  const visibleScope = (model.scopeClassifications ?? ["public"]).join(", ");
  const dataPlane = context.agentDataPlane;
  const dataPlaneLabel =
    dataPlane === "live_llm"
      ? t("transparency.dataPlane.liveLlm")
      : t("transparency.dataPlane.offlinePack");
  const packLabel =
    model.packId === METALCRAFT_PACK_ID
      ? t("catalog.compactStatus.metalcraftPack")
      : (model.packId ?? t("catalog.compactStatus.defaultPack"));
  const restricted = model.enterpriseCatalogState?.kind === "access_restricted";
  const accessHref =
    model.query.trim() && model.packId
      ? `/login?next=${encodeURIComponent(
          `/catalog-search?q=${encodeURIComponent(model.query)}&pack=${encodeURIComponent(model.packId)}`
        )}`
      : "/login?next=%2Fcatalog-search";
  const scopeDescription = model.scopePublic
    ? t("transparency.catalog.desc.publicUrl")
    : t(scopeView.descriptionKey);

  return {
    scopeView,
    visibleScope,
    dataPlaneLabel,
    packLabel,
    restricted,
    accessHref,
    scopeDescription,
  };
}
