import type { PolicyDecisionContract } from "~/shared/contracts";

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
