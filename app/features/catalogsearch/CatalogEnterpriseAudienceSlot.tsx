import type { ReactNode } from "react";

/** Places audience entry above or below catalog results for integration-first layout. */
export function CatalogEnterpriseAudienceSlot({
  integrationFirst,
  position,
  children,
}: {
  integrationFirst: boolean;
  position: "before-results" | "after-results";
  children: ReactNode;
}) {
  if (!children) return null;
  const showBefore = position === "before-results" && !integrationFirst;
  const showAfter = position === "after-results" && integrationFirst;
  if (!showBefore && !showAfter) return null;
  return <>{children}</>;
}
