import { Compass, Sparkles } from "lucide-react";
import { Link } from "react-router";

import { SegmentedNav, SegmentedNavItem } from "~/components/ui/SegmentedNav";
import { askHomeHref, overviewHomeHref } from "~/lib/workspace-mode";
import { useI18n } from "~/shared/i18n/context";
import { cn } from "~/shared/utils/cn";

import { useWorkspaceSession } from "./WorkspaceSession";

type WorkspaceViewSwitcherProps = {
  className?: string;
};

/**
 * Ask ↔ Overview destinations. Label density (not icon-only, not Switch).
 * On narrow viewports items shrink so the h-12 topbar does not overflow.
 * Overview always lands on the locale overview home (same as the sidebar Overview).
 */
export function WorkspaceViewSwitcher({
  className,
}: WorkspaceViewSwitcherProps) {
  const { t, locale } = useI18n();
  const { mode, rememberCurrentIfOverview } = useWorkspaceSession();

  const itemClass =
    "min-w-0 gap-space-4 px-space-8 sm:min-w-28 sm:gap-inline sm:px-stack-dense";

  return (
    <SegmentedNav
      aria-label={t("home.nav.switcher")}
      className={cn("max-w-full shrink", className)}
    >
      <SegmentedNavItem asChild current={mode === "ask"} className={itemClass}>
        <Link to={askHomeHref(locale)} onClick={rememberCurrentIfOverview}>
          <Sparkles className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{t("home.nav.ask")}</span>
        </Link>
      </SegmentedNavItem>
      <SegmentedNavItem
        asChild
        current={mode === "overview"}
        className={itemClass}
      >
        <Link to={overviewHomeHref(locale)}>
          <Compass className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{t("home.nav.overview")}</span>
        </Link>
      </SegmentedNavItem>
    </SegmentedNav>
  );
}
