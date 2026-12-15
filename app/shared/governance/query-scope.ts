import type { Principal } from "@ai-search-portal/contracts";

export type ClassificationTier = "public" | "internal" | "PII" | "confidential";

export type QueryScopeMode = "anonymous" | "signed_in";

export type QueryScopeView = {
  mode: QueryScopeMode;
  identityLabel: string;
  opaRole: string | null;
  authRole: string | null;
  allowedClassifications: ClassificationTier[];
  descriptionKey: string;
};

const ALL_TIERS: ClassificationTier[] = [
  "public",
  "internal",
  "PII",
  "confidential",
];

export function resolveQueryScope(
  principal: Principal | null,
  t: (key: string, vars?: Record<string, string>) => string
): QueryScopeView {
  if (!principal) {
    return {
      mode: "anonymous",
      identityLabel: t("queryScope.identity.anonymous"),
      opaRole: null,
      authRole: null,
      allowedClassifications: ["public"],
      descriptionKey: "queryScope.desc.anonymous",
    };
  }
  return {
    mode: "signed_in",
    identityLabel: t("queryScope.identity.signedIn", {
      role: t(`login.role.${principal.authRole}`),
      opa: principal.opaRole,
    }),
    opaRole: principal.opaRole,
    authRole: principal.authRole,
    allowedClassifications: ALL_TIERS,
    descriptionKey: "queryScope.desc.signedIn",
  };
}

export function classificationVisibleInScope(
  classification: string,
  scope: QueryScopeView
): boolean {
  return scope.allowedClassifications.includes(
    classification as ClassificationTier
  );
}
