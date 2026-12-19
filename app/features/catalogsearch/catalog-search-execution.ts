import type { CrossPageResultState } from "~/shared/navigation/cross-page-contract";

export type CatalogSearchExecutionKind = "ready" | "timeout" | "error";

export type CatalogSearchExecutionState = {
  kind: CatalogSearchExecutionKind;
  /** Stable marker for E2E / degraded demos (distinct from primary empty verdict). */
  reason?: "upstream_timeout" | "upstream_error" | "simulated";
};

export function parseCatalogSearchExecutionParam(
  raw: string | null | undefined
): CatalogSearchExecutionState | null {
  const value = raw?.trim().toLowerCase();
  if (value === "timeout") {
    return { kind: "timeout", reason: "simulated" };
  }
  if (value === "error") {
    return { kind: "error", reason: "simulated" };
  }
  return null;
}

export function executionToResultState(
  execution: CatalogSearchExecutionState | null | undefined
): CrossPageResultState {
  if (!execution || execution.kind === "ready") return "ready";
  return execution.kind;
}
