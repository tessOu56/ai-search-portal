import type { AuthRole } from "@ai-search-portal/contracts";

export type CatalogTransparencyContext = {
  mode: "anonymous" | "signed_in";
  authRole: AuthRole | null;
  opaRole: string | null;
  agentDataPlane: "offline_pack" | "live_llm";
};
