import fs from "node:fs";
import path from "node:path";

import {
  type SearchTimeoutIncidentArtifact,
  searchTimeoutIncidentArtifactSchema,
} from "@ai-search-portal/contracts";

const ARTIFACT_PATH = path.join(
  process.cwd(),
  "content",
  "case-studies",
  "search-timeout-incident.json"
);

export function loadSearchTimeoutIncidentArtifact(): SearchTimeoutIncidentArtifact {
  const raw = fs.readFileSync(ARTIFACT_PATH, "utf8");
  return searchTimeoutIncidentArtifactSchema.parse(JSON.parse(raw));
}
