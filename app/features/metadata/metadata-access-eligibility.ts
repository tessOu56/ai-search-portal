import type {
  MetadataAssetDetailContract,
  PolicyDecisionContract,
} from "~/shared/contracts";

export type MetadataAccessEligibility = {
  canRequest: boolean;
  blocked: boolean;
  allowedWithoutApproval: boolean;
};

export function resolveMetadataAccessEligibility(
  policyDecision: PolicyDecisionContract
): MetadataAccessEligibility {
  const allowedWithoutApproval =
    policyDecision.allow && !policyDecision.need_approval;
  const canRequest = policyDecision.allow || policyDecision.need_approval;
  return {
    canRequest,
    blocked: !canRequest,
    allowedWithoutApproval,
  };
}

export type MetadataPurposeRoleComboBlockedContext = {
  signedIn: boolean;
  classification: MetadataAssetDetailContract["classification"];
  hasAggregateCatalogProfile: boolean;
};

/**
 * Hard-deny purpose+role combos that must not start an access request (ops/analyst on governed assets).
 * Guest public / aggregate browse keeps the policy simulator disclaimer even when the mock policy is default-deny.
 */
export function isMetadataPurposeRoleComboBlocked(
  policyDecision: PolicyDecisionContract,
  context: MetadataPurposeRoleComboBlockedContext
): boolean {
  const { blocked } = resolveMetadataAccessEligibility(policyDecision);
  const guestBrowsableSimulator =
    !context.signedIn &&
    (context.hasAggregateCatalogProfile || context.classification === "public");
  return blocked && !guestBrowsableSimulator;
}
