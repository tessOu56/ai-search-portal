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

type QueryScopeBarProps = {
  className?: string;
};

export function QueryScopeBar({ className }: QueryScopeBarProps) {
  const { t } = useI18n();
  const root = useRouteLoaderData("root") as RootScopeData | undefined;
  const raw = root?.queryScope;
  const [open, setOpen] = useState(false);
  if (!raw) return null;
  const principal =
    raw.mode === "signed_in" && raw.authRole && raw.opaRole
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
        "border-b border-border bg-background px-space-16 py-space-8 text-type-12 md:text-type-14",
        className
      )}
      data-testid="query-scope-bar"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-space-8">
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">
            {t("queryScope.currentIdentity")}:
          </span>{" "}
          {scope.identityLabel}
          {" · "}
          <span className="font-medium text-foreground">
            {t("queryScope.currentScope")}:
          </span>{" "}
          {scope.allowedClassifications.join(", ")}
          {" · "}
          <span className="font-medium text-foreground">
            {t("transparency.chat.agent")}:
          </span>{" "}
          {dataPlaneLabel}
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          data-testid="query-scope-toggle"
        >
          {open ? t("queryScope.hideDetail") : t("queryScope.showDetail")}
        </Button>
      </div>
      {open ? (
        <p
          className="mx-auto mt-space-8 max-w-6xl text-muted-foreground"
          data-testid="query-scope-detail"
        >
          {t(scope.descriptionKey)}
        </p>
      ) : null}
    </div>
  );
}
