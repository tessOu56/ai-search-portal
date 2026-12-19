import { z } from "zod";

/** Catalog portal entry audience — one product, two first-class entry paths. */
export const portalAudienceSchema = z.enum([
  "internal-ops",
  "external-partners",
]);

export type PortalAudience = z.infer<typeof portalAudienceSchema>;

export const PORTAL_AUDIENCE_DEFAULT: PortalAudience = "internal-ops";

export function parsePortalAudience(
  raw: string | null | undefined
): PortalAudience {
  const trimmed = raw?.trim();
  if (trimmed === "external-partners") return "external-partners";
  return PORTAL_AUDIENCE_DEFAULT;
}
