import { type ReactNode, useLayoutEffect, useRef } from "react";
import {
  Link,
  useLocation,
  useRouteLoaderData,
  useSearchParams,
} from "react-router";

import { BrandMark } from "~/components/ui/BrandMark";
import {
  brandHref,
  emitAskHomeReset,
  workspaceModeFromLocation,
} from "~/lib/workspace-mode";
import { useI18n } from "~/shared/i18n/context";
import { cn } from "~/shared/utils/cn";

import { WorkspaceViewSwitcher } from "./WorkspaceViewSwitcher";

type WorkspaceTopbarProps = {
  trailingStart?: ReactNode;
  trailing?: ReactNode;
  onBrandClick?: () => void;
  className?: string;
};

export function WorkspaceTopbar({
  trailingStart,
  trailing,
  onBrandClick,
  className,
}: WorkspaceTopbarProps) {
  const { t, locale } = useI18n();
  const root = useRouteLoaderData("root") as
    { sessionAuthRole?: "requester" | "reviewer" | "admin" | null } | undefined;
  const sessionAuthRole = root?.sessionAuthRole ?? null;
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const mode = workspaceModeFromLocation(pathname, searchParams);
  const to = brandHref(mode, locale);
  const title = t("app.title");
  const headerRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const sync = () => {
      document.documentElement.style.setProperty(
        "--chrome-topbar",
        `${el.offsetHeight}px`
      );
    };
    sync();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <header
      ref={headerRef}
      data-testid="workspace-topbar"
      className={cn(
        "bg-background/90 sticky top-0 z-20 shrink-0 border-b border-border backdrop-blur-md",
        className
      )}
    >
      <div className="flex min-h-12 w-full flex-wrap items-center justify-between gap-space-8 px-space-16 py-space-8 md:flex-nowrap md:px-space-32 md:py-0">
        <Link
          to={to}
          onClick={() => {
            if (mode === "ask") emitAskHomeReset();
            onBrandClick?.();
          }}
          className="flex min-w-0 shrink items-center text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={title}
        >
          <BrandMark
            size="sm"
            lockup="mark"
            className="text-foreground md:hidden"
          />
          <BrandMark
            size="sm"
            lockup="horizontal"
            wordmark={title}
            className="hidden text-foreground md:inline-flex"
          />
        </Link>
        <div className="flex min-w-0 max-w-full shrink-0 flex-wrap items-center justify-end gap-space-4 sm:flex-nowrap">
          <Link
            to="/catalog-search"
            className="hidden min-h-11 items-center rounded-[var(--radius)] border border-border bg-card px-space-16 text-type-14 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
          >
            {t("chrome.search")}
          </Link>
          {trailingStart}
          {sessionAuthRole === "admin" ? (
            <Link
              to="/access-requests/audit"
              className="text-type-14 font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="topnav-admin-audit"
            >
              {t("nav.audit-trail")}
            </Link>
          ) : null}
          {trailing}
          <WorkspaceViewSwitcher />
        </div>
      </div>
    </header>
  );
}
