export type CrossPageResultState =
  | "accessible"
  | "restricted_found"
  | "related_docs_only"
  | "empty"
  | "loading"
  | "timeout"
  | "error"
  | "ready";

export type CrossPageContractAttrs = {
  "data-pack"?: string;
  "data-asset-id"?: string;
  "data-purpose": string;
  "data-result-state": CrossPageResultState;
};

export function buildCrossPageContractAttrs(args: {
  packId?: string;
  assetId?: string;
  purpose: string;
  resultState: CrossPageResultState;
}): CrossPageContractAttrs {
  return {
    ...(args.packId ? { "data-pack": args.packId } : {}),
    ...(args.assetId ? { "data-asset-id": args.assetId } : {}),
    "data-purpose": args.purpose,
    "data-result-state": args.resultState,
  };
}
