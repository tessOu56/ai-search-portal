import {
  accessRequestLifecycleStatusSchema,
  auditOutcomeSchema,
} from "@ai-search-portal/contracts";
import { useEffect } from "react";
import { Form, Link, useLocation, useNavigate } from "react-router";

import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import {
  activeGovernanceFilterEntries,
  GOVERNANCE_LIST_MODE_CURSOR,
  GOVERNANCE_LIST_MODE_PARAM,
  governanceResetFiltersHref,
} from "~/shared/governance/governance-list-url";
import { useI18n } from "~/shared/i18n/context";

export type GovernanceListKind = "audit" | "access";

type GovernanceListControlsProps = {
  kind: GovernanceListKind;
  showPendingOnly?: boolean;
};

const INPUT_CLASS =
  "h-9 rounded-[var(--radius)] border border-input bg-background px-3 text-sm text-foreground";

export function GovernanceListControls({
  kind,
  showPendingOnly = false,
}: GovernanceListControlsProps) {
  const { t } = useI18n();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const navigate = useNavigate();
  const resetHref = governanceResetFiltersHref(location.pathname, params);
  const activeFilters = activeGovernanceFilterEntries(params);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA")
      ) {
        return;
      }
      void navigate(resetHref);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, resetHref]);

  const statusOptions =
    kind === "audit"
      ? auditOutcomeSchema.options
      : accessRequestLifecycleStatusSchema.options;

  return (
    <section
      className="space-y-stack-dense rounded-[var(--radius)] border border-border p-space-16"
      data-testid="governance-list-controls"
      aria-labelledby="governance-list-controls-heading"
    >
      <h2
        id="governance-list-controls-heading"
        className="text-type-14 font-medium text-foreground"
      >
        {t("governance.list.filtersTitle")}
      </h2>
      <Form method="get" className="grid gap-stack-dense lg:grid-cols-2">
        <input
          type="hidden"
          name={GOVERNANCE_LIST_MODE_PARAM}
          value={GOVERNANCE_LIST_MODE_CURSOR}
        />
        {params.get("sessionRole") ? (
          <input
            type="hidden"
            name="sessionRole"
            value={params.get("sessionRole") ?? ""}
          />
        ) : null}
        <label className="grid gap-space-4">
          <span className="text-type-12 text-muted-foreground">
            {t("governance.list.search")}
          </span>
          <input
            className={INPUT_CLASS}
            name="q"
            defaultValue={params.get("q") ?? ""}
            placeholder={t("governance.list.searchPlaceholder")}
            data-testid="governance-filter-q"
          />
        </label>
        {kind === "audit" ? (
          <label className="grid gap-space-4">
            <span className="text-type-12 text-muted-foreground">
              {t("governance.list.action")}
            </span>
            <input
              className={INPUT_CLASS}
              name="action"
              defaultValue={params.get("action") ?? ""}
              placeholder="access_request.approve"
              data-testid="governance-filter-action"
            />
          </label>
        ) : null}
        <label className="grid gap-space-4">
          <span className="text-type-12 text-muted-foreground">
            {t("governance.list.status")}
          </span>
          <select
            className={INPUT_CLASS}
            name="status"
            defaultValue={params.get("status") ?? ""}
            data-testid="governance-filter-status"
          >
            <option value="">{t("governance.list.anyStatus")}</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-space-4">
          <span className="text-type-12 text-muted-foreground">
            {t("governance.list.actor")}
          </span>
          <input
            className={INPUT_CLASS}
            name="actor"
            defaultValue={params.get("actor") ?? ""}
            data-testid="governance-filter-actor"
          />
        </label>
        <label className="grid gap-space-4">
          <span className="text-type-12 text-muted-foreground">
            {t("governance.list.from")}
          </span>
          <input
            className={INPUT_CLASS}
            type="datetime-local"
            name="from"
            defaultValue={params.get("from") ?? ""}
            data-testid="governance-filter-from"
          />
        </label>
        <label className="grid gap-space-4">
          <span className="text-type-12 text-muted-foreground">
            {t("governance.list.to")}
          </span>
          <input
            className={INPUT_CLASS}
            type="datetime-local"
            name="to"
            defaultValue={params.get("to") ?? ""}
            data-testid="governance-filter-to"
          />
        </label>
        <label className="grid gap-space-4">
          <span className="text-type-12 text-muted-foreground">
            {t("governance.list.pageSize")}
          </span>
          <input
            className={INPUT_CLASS}
            name="limit"
            inputMode="numeric"
            defaultValue={params.get("limit") ?? "20"}
            data-testid="governance-filter-limit"
          />
        </label>
        {showPendingOnly ? (
          <label className="flex items-center gap-space-8 text-type-14">
            <input
              type="checkbox"
              name="pendingOnly"
              value="1"
              defaultChecked={params.get("pendingOnly") === "1"}
              data-testid="governance-filter-pending"
            />
            {t("governance.list.pendingOnly")}
          </label>
        ) : null}
        <div className="flex flex-wrap items-center gap-space-8 lg:col-span-2">
          <Button
            type="submit"
            size="sm"
            data-testid="governance-apply-filters"
          >
            {t("governance.list.apply")}
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link
              to={resetHref}
              data-testid="governance-reset-filters"
              aria-keyshortcuts="Escape"
            >
              {t("governance.list.reset")}
            </Link>
          </Button>
        </div>
      </Form>
      {activeFilters.length > 0 ? (
        <ul
          className="flex flex-wrap gap-space-8"
          aria-label={t("governance.list.activeFilters")}
        >
          {activeFilters.map((entry) => (
            <li key={entry.key}>
              <Badge variant="secondary">{entry.label}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
