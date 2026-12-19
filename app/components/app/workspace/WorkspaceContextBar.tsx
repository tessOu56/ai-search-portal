import { useState } from "react";
import { useRouteLoaderData } from "react-router";

import { Button } from "~/components/ui/Button";
import {
  type QueryScopeView,
  resolveQueryScope,
} from "~/shared/governance/query-scope";
import { useI18n } from "~/shared/i18n/context";
import { cn } from "~/shared/utils/cn";

type RootScopeData = {
  queryScope?: {
    mode: "anonymous" | "signed_in";
    authRole: "requester" | "reviewer" | "admin" | null;
    opaRole: string | null;
    allowedClassifications: readonly string[];
  };
  agentDataPlane?: "offline_pack" | "live_llm";
};

/**
 * One-line demo + identity disclosure. Details stay expandable so the
 * data boundary remains visible without occupying two chrome rows.
 * Surface: product.
 */
export function WorkspaceContextBar({ className }: { className?: string }) {
  const { t } = useI18n();
  const root = useRouteLoaderData("root") as RootScopeData | undefined;
  const raw = root?.queryScope;
  const [open, setOpen] = useState(false);
  const principal =
    raw?.mode === "signed_in" && raw.authRole && raw.opaRole
      ? {
          id: "session",
          authRole: raw.authRole,
          opaRole: raw.opaRole as "analyst" | "data_admin" | "engineer",
        }
      : null;
  const scope: QueryScopeView = resolveQueryScope(principal, t);
  const dataPlane = root?.agentDataPlane ?? "offline_pack";
  const dataPlaneLabel =
    dataPlane === "live_llm"
      ? t("transparency.dataPlane.liveLlm")
      : t("transparency.dataPlane.offlinePack");

  return (
    <div
      className={cn(
        "bg-muted/40 border-b border-border px-space-16 py-space-8 text-type-12 md:text-type-14",
        className
      )}
      data-testid="sample-workspace-banner"
      role="note"
    >
      <div
        className="mx-auto flex max-w-6xl items-center justify-between gap-space-8"
        data-testid="query-scope-bar"
      >
        <p className="min-w-0 truncate text-muted-foreground">
          <span className="font-medium text-foreground">
            {t("workspace.context.line", { identity: scope.identityLabel })}
          </span>
          <span className="hidden sm:inline">
            {" · "}
            {t("queryScope.currentScope")}:{" "}
            {scope.allowedClassifications.join(", ")}
          </span>
        </p>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="shrink-0"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          data-testid="query-scope-toggle"
        >
          {open
            ? t("workspace.context.collapse")
            : t("workspace.context.expand")}
        </Button>
      </div>
      {open ? (
        <div
          className="mx-auto mt-space-8 max-w-6xl space-y-space-4 text-muted-foreground"
          data-testid="query-scope-detail"
        >
          <p className="font-medium text-foreground">
            {t("banner.sample.title")}
          </p>
          <p>{t("banner.sample.body")}</p>
          <p>{t(scope.descriptionKey)}</p>
          <p>
            {t("transparency.chat.agent")}: {dataPlaneLabel}
          </p>
        </div>
      ) : null}
    </div>
  );
}
