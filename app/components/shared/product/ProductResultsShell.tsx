import { type ReactNode, useId } from "react";

import { EmptyState } from "~/components/ui/EmptyState";
import { Skeleton } from "~/components/ui/Skeleton";
import { useI18n } from "~/shared/i18n/context";

export type ProductResultsShellProps = {
  title: string;
  description?: string;
  isLoading?: boolean;
  isEmpty?: boolean;
  loadingLabel?: string;
  emptyMessage: string;
  emptyAction?: ReactNode;
  headerExtra?: ReactNode;
  children: ReactNode;
  pagination?: ReactNode;
  skeletonRows?: number;
};

/**
 * Results block without an outer card — DataTable / list owns its own surface.
 * Loading and empty still use SDK Skeleton / EmptyState.
 */
export function ProductResultsShell({
  title,
  description,
  isLoading = false,
  isEmpty = false,
  loadingLabel = "Loading results",
  emptyMessage,
  emptyAction,
  headerExtra,
  children,
  pagination,
  skeletonRows = 3,
}: ProductResultsShellProps) {
  const headingId = useId();
  const { t } = useI18n();
  return (
    <section className="flex flex-col gap-stack" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-start justify-between gap-space-8">
        <div className="flex flex-col gap-space-4">
          <h2
            id={headingId}
            className="text-type-16 font-medium text-foreground"
          >
            {title}
          </h2>
          {description ? (
            <p className="text-type-14 text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {headerExtra}
      </div>
      <div className="flex flex-col gap-stack">
        {isLoading ? (
          <div
            role="status"
            aria-label={loadingLabel}
            className="flex flex-col gap-space-8"
          >
            {Array.from({ length: skeletonRows }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : isEmpty ? (
          <EmptyState title={emptyMessage} action={emptyAction} />
        ) : (
          <div className="relative">
            <p className="mb-space-4 hidden text-type-12 text-muted-foreground max-[820px]:block">
              {t("catalog.table.scrollHint")}
            </p>
            <div
              className="-mx-space-4 overflow-x-auto px-space-4 sm:mx-0 sm:px-0"
              data-testid="results-table-scroll"
            >
              {children}
            </div>
          </div>
        )}
        {pagination}
      </div>
    </section>
  );
}
