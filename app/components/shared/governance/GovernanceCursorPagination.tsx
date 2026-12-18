import type { GovernanceListMeta } from "@ai-search-portal/contracts";
import { Link } from "react-router";

import { governancePaginationHref } from "~/shared/governance/governance-list-url";
import { useI18n } from "~/shared/i18n/context";

type GovernanceCursorPaginationProps = {
  pathname: string;
  searchParams: URLSearchParams;
  meta?: GovernanceListMeta;
};

const LINK_CLASS = "text-sm font-medium text-primary hover:underline";
const DISABLED_CLASS = "text-sm text-muted-foreground";

export function GovernanceCursorPagination({
  pathname,
  searchParams,
  meta,
}: GovernanceCursorPaginationProps) {
  const { t } = useI18n();
  if (!meta) return null;

  const prevHref = governancePaginationHref(
    pathname,
    searchParams,
    meta,
    "prev"
  );
  const nextHref = governancePaginationHref(
    pathname,
    searchParams,
    meta,
    "next"
  );
  const canPrev = Boolean(searchParams.get("cursor") || meta.prevCursor);
  const canNext = meta.hasMore && Boolean(meta.nextCursor);

  if (!canPrev && !canNext) return null;

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-space-8"
      aria-label={t("governance.list.pagination")}
      data-testid="governance-cursor-pagination"
    >
      {canPrev && prevHref ? (
        <Link to={prevHref} className={LINK_CLASS} rel="prev">
          {t("governance.list.prev")}
        </Link>
      ) : (
        <span className={DISABLED_CLASS} aria-disabled="true">
          {t("governance.list.prev")}
        </span>
      )}
      <span className="text-type-12 text-muted-foreground">
        {t("governance.list.matched", {
          count: String(meta.totalMatched),
        })}
      </span>
      {canNext && nextHref ? (
        <Link to={nextHref} className={LINK_CLASS} rel="next">
          {t("governance.list.next")}
        </Link>
      ) : (
        <span className={DISABLED_CLASS} aria-disabled="true">
          {t("governance.list.next")}
        </span>
      )}
    </nav>
  );
}
