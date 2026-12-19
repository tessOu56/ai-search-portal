import type {
  MetadataAssetDetailContract,
  PolicyDecisionContract,
} from "~/shared/contracts";

import { isMetadataPurposeRoleComboBlocked } from "./metadata-access-eligibility";

export type AssetPermissionPreviewInput = {
  asset: Pick<
    MetadataAssetDetailContract,
    "classification" | "aggregateCatalogProfile"
  >;
  policyDecision: PolicyDecisionContract;
  signedIn: boolean;
  authRole: "requester" | "reviewer" | "admin" | null;
  simulatedRole: string;
  purpose: string;
};

export type AssetPermissionPreviewLineKeys = {
  documentation: string;
  dataAccess: string;
  current: string;
};

function documentationLineKey(
  classification: MetadataAssetDetailContract["classification"],
  signedIn: boolean
): string {
  if (classification === "public") {
    return "metadata.asset.permission.documentation.public";
  }
  return signedIn
    ? "metadata.asset.permission.documentation.signedIn"
    : "metadata.asset.permission.documentation.guest";
}

function dataAccessLineKey(
  asset: AssetPermissionPreviewInput["asset"]
): string {
  if (asset.aggregateCatalogProfile) {
    return "metadata.asset.permission.data.aggregateSynthetic";
  }
  if (asset.classification === "PII") {
    return "metadata.asset.permission.data.piiGoverned";
  }
  if (asset.classification === "internal") {
    return "metadata.asset.permission.data.internalAuth";
  }
  if (asset.classification === "public") {
    return "metadata.asset.permission.data.publicSpec";
  }
  return "metadata.asset.permission.data.syntheticOnly";
}

function currentLineKey(
  input: AssetPermissionPreviewInput,
  policyAllows: boolean
): string {
  const { asset, signedIn, simulatedRole, policyDecision } = input;
  if (
    isMetadataPurposeRoleComboBlocked(policyDecision, {
      signedIn,
      classification: asset.classification,
      hasAggregateCatalogProfile: Boolean(asset.aggregateCatalogProfile),
    }) &&
    !asset.aggregateCatalogProfile
  ) {
    return "metadata.asset.permission.current.comboDenied";
  }
  if (asset.aggregateCatalogProfile && !policyAllows) {
    return "metadata.asset.permission.current.guestAggregate";
  }
  if (!signedIn) {
    if (simulatedRole === "data_admin") {
      return "metadata.asset.permission.current.simulatorGuestWarning";
    }
    if (
      asset.classification === "PII" ||
      asset.classification === "confidential" ||
      asset.classification === "internal"
    ) {
      return "metadata.asset.permission.current.guestRestricted";
    }
    return "metadata.asset.permission.current.guestBrowse";
  }
  if (policyAllows) {
    return "metadata.asset.permission.current.signedInAllowed";
  }
  if (policyDecision.need_approval) {
    return "metadata.asset.permission.current.signedInNeedsRequest";
  }
  return "metadata.asset.permission.current.signedInDenied";
}

/**
 * Resolves i18n keys for the 3-line permission preview (metadata.asset.permission.*).
 */
export function resolveAssetPermissionPreviewLines(
  input: AssetPermissionPreviewInput
): AssetPermissionPreviewLineKeys {
  const policyAllows =
    input.policyDecision.allow && !input.policyDecision.need_approval;

  return {
    documentation: documentationLineKey(
      input.asset.classification,
      input.signedIn
    ),
    dataAccess: dataAccessLineKey(input.asset),
    current: currentLineKey(input, policyAllows),
  };
}
