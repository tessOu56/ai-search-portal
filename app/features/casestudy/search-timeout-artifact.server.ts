import { searchTimeoutIncidentArtifactSchema } from "@ai-search-portal/contracts";

import searchTimeoutIncidentArtifact from "../../../content/case-studies/search-timeout-incident.json";

/** Bundled at build time so Workers runtime does not rely on fs.readFileSync. */
export function loadSearchTimeoutIncidentArtifact() {
  return searchTimeoutIncidentArtifactSchema.parse(
    searchTimeoutIncidentArtifact
  );
}
