import type { AccessApplicationContract } from "~/shared/contracts";

export type AccessApplicationContext = {
  assetId: string;
  requesterId: string;
  purpose: string;
  role: string;
};

/** True when the row is the same requester, asset, purpose, and role. */
export function accessApplicationMatchesContext(
  application: Pick<
    AccessApplicationContract,
    "assetId" | "requesterId" | "purpose" | "role"
  >,
  context: AccessApplicationContext
): boolean {
  return (
    application.assetId === context.assetId &&
    application.requesterId === context.requesterId &&
    application.purpose === context.purpose &&
    application.role === context.role
  );
}

/**
 * Latest application (by updatedAt) that matches the full access context.
 * Rows are expected newest-first when passed from the store list.
 */
export function findLatestMatchingAccessApplication(
  applications: AccessApplicationContract[],
  context: AccessApplicationContext
): AccessApplicationContract | null {
  for (const row of applications) {
    if (accessApplicationMatchesContext(row, context)) return row;
  }
  return null;
}

export function isPendingApprovalApplication(
  application: AccessApplicationContract
): boolean {
  return application.status === "pending_approval";
}
