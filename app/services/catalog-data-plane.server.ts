/**
 * Whether this deployment has a live production warehouse query plane attached.
 * Public Workers catalog metadata is real; ad-hoc warehouse SQL is a separate attachment.
 */
export function isCatalogWarehouseLiveAttached(): boolean {
  return process.env.CATALOG_WAREHOUSE_LIVE === "true";
}
