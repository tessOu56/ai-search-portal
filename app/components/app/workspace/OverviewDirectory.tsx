import {
  Link,
  useLocation,
  useRouteLoaderData,
  useSearchParams,
} from "react-router";

import { SideNav, SideNavItem, SideNavSection } from "~/components/ui/SideNav";
import {
  EXPERIENCE_NAV,
  EXPERIENCE_NAV_SECTIONS,
  experienceNavIsActive,
  type ExperienceNavSectionId,
} from "~/lib/experience-nav";
import { useI18n } from "~/shared/i18n/context";

const COLLAPSIBLE_SECTIONS = new Set<ExperienceNavSectionId>([
  "catalogs",
  "support",
]);

function DirectorySections({ onNavigate }: { onNavigate?: () => void }) {
  const { t, locale } = useI18n();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const root = useRouteLoaderData("root") as
    { sessionAuthRole?: "requester" | "reviewer" | "admin" | null } | undefined;
  const sessionAuthRole = root?.sessionAuthRole ?? null;
  const showAccessReview =
    sessionAuthRole === "reviewer" || sessionAuthRole === "admin";
  const showAuditTrail = sessionAuthRole === "admin";

  return (
    <div className="eds-surface-enter">
      {EXPERIENCE_NAV_SECTIONS.map((section) => {
        const entries = EXPERIENCE_NAV.filter((entry) => {
          if (entry.labelKey === "nav.access-review" && !showAccessReview) {
            return false;
          }
          if (entry.labelKey === "nav.audit-trail" && !showAuditTrail) {
            return false;
          }
          return entry.section === section.id;
        });
        if (entries.length === 0) return null;
        const hasCurrent = entries.some((entry) =>
          experienceNavIsActive(entry, pathname, searchParams)
        );
        const collapsible = COLLAPSIBLE_SECTIONS.has(section.id);
        return (
          <SideNavSection
            key={section.id}
            title={t(section.titleKey)}
            collapsible={collapsible}
            defaultOpen={!collapsible || hasCurrent}
          >
            {entries.map((entry) => {
              const active = experienceNavIsActive(
                entry,
                pathname,
                searchParams
              );
              return (
                <SideNavItem key={entry.href} asChild current={active}>
                  <Link
                    to={
                      entry.href === "/?view=dashboard" && locale === "en"
                        ? "/en?view=dashboard"
                        : entry.href
                    }
                    onClick={onNavigate}
                  >
                    {t(entry.labelKey)}
                  </Link>
                </SideNavItem>
              );
            })}
          </SideNavSection>
        );
      })}
    </div>
  );
}

type OverviewDirectoryProps = {
  mobileOpen?: boolean;
  onNavigate?: () => void;
};

/**
 * Overview directory. Mobile left Sheet overlay; md+ sticky SideNav rail.
 * Surface: product — Quiet directory, not a second marketing column.
 */
export function OverviewDirectory({
  mobileOpen = false,
  onNavigate,
}: OverviewDirectoryProps) {
  const { t } = useI18n();
  const directoryLabel = t("nav.directory");

  return (
    <>
      {mobileOpen ? (
        <SideNav
          variant="overlay"
          title={directoryLabel}
          aria-label={directoryLabel}
          id="overview-directory"
          onDismiss={onNavigate}
        >
          <DirectorySections onNavigate={onNavigate} />
        </SideNav>
      ) : null}
      <SideNav
        variant="rail"
        aria-label={directoryLabel}
        id="overview-directory-desktop"
        className="hidden md:flex"
      >
        <DirectorySections />
      </SideNav>
    </>
  );
}
