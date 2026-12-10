import { Compass, Sparkles } from "lucide-react";
import { Link } from "react-router";

import { SegmentedNav, SegmentedNavItem } from "~/components/ui/SegmentedNav";
import { ASK_HOME, OVERVIEW_HOME } from "~/lib/workspace-mode";
import { useI18n } from "~/shared/i18n/context";
import { cn } from "~/shared/utils/cn";

import { useWorkspaceSession } from "./WorkspaceSession";

type WorkspaceViewSwitcherProps = {
  className?: string;
};

/**
 * Ask ↔ Overview destinations. Label density (not icon-only, not Switch).
 * On narrow viewports items shrink so the h-12 topbar does not overflow.
 * Overview always lands on /?view=dashboard (same as the sidebar Overview).
 */
export function WorkspaceViewSwitcher({
  className,
}: WorkspaceViewSwitcherProps) {
  const { t } = useI18n();
  const { mode, rememberCurrentIfOverview } = useWorkspaceSession();

  const itemClass =
    "min-w-0 gap-space-4 px-space-8 sm:min-w-28 sm:gap-inline sm:px-stack-dense";

  return (
    <SegmentedNav
      aria-label={t("home.nav.switcher")}
      className={cn("max-w-full shrink", className)}
    >
      <SegmentedNavItem asChild current={mode === "ask"} className={itemClass}>
        <Link to={ASK_HOME} onClick={rememberCurrentIfOverview}>
          <Sparkles className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{t("home.nav.ask")}</span>
        </Link>
      </SegmentedNavItem>
      <SegmentedNavItem
        asChild
        current={mode === "overview"}
        className={itemClass}
      >
        <Link to={OVERVIEW_HOME}>
          <Compass className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{t("home.nav.overview")}</span>
        </Link>
      </SegmentedNavItem>
    </SegmentedNav>
  );
}
