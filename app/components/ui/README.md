# components/ui — re-exports from @is_tess/components

`Button.tsx` is a local vendored variant (eds-press interaction kit) until `@is_tess/components` ships the same motion behavior. Other files remain thin re-exports.

Keep the barrel thin: only surfaces used by Portal. New product-surface screens should prefer DataTable / EmptyState / Skeleton / Stack / Grid / Panel / Toolbar (`appearance="plain"` for search) / StatusChip / Switch / SegmentedNav / SideNav over DIY grids.
