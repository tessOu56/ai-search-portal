import { inferIndustryFacetsFromText } from "@ai-search-portal/contracts";
import { Link, useLocation, useRouteLoaderData } from "react-router";

import { ChatRequestIdCopy } from "~/components/shared/chat/ChatRequestIdCopy";
import { Button } from "~/components/ui/Button";
import { Panel } from "~/components/ui/Panel";
import { Stack } from "~/components/ui/Stack";
import { loginPath } from "~/shared/api/paths";
import { useI18n } from "~/shared/i18n/context";
import {
  buildCatalogSearchUrl,
  buildMetadataSearchUrl,
  type CatalogSearchUrlParams,
  resolveCatalogFallbackFromQuery,
} from "~/shared/navigation";

export type AiFallbackReason =
  | "error"
  | "timeout"
  | "guardrail"
  | "low-confidence"
  | "unauthenticated"
  | "unavailable";

export type AiFallbackPanelProps = {
  /** The user's last query — preserved so the manual path can take over. */
  query: string;
  /** Quick type-filter shortcuts offered alongside the main takeover link. */
  types?: string[];
  /** Why the manual path opened — adjusts copy only; URLs stay the same. */
  reason?: AiFallbackReason;
  /** Correlates this degraded path with server logs when support is involved. */
  requestId?: string;
  /** Re-run the same query on the AI path (timeout / transient errors). */
  onRetry?: () => void;
  packId?: string;
  journeyTask?: string;
};

const REASON_TITLE: Record<AiFallbackReason, string> = {
  error: "chat.fallback.title",
  timeout: "chat.fallback.reason.timeout",
  guardrail: "chat.fallback.reason.guardrail",
  "low-confidence": "chat.fallback.reason.lowConfidence",
  unauthenticated: "chat.fallback.reason.unauthenticated",
  unavailable: "chat.fallback.reason.unavailable",
};

const REASON_DESCRIPTION: Record<AiFallbackReason, string> = {
  error: "chat.fallback.description",
  timeout: "chat.fallback.reason.timeoutDescription",
  guardrail: "chat.fallback.reason.guardrailDescription",
  "low-confidence": "chat.fallback.reason.lowConfidenceDescription",
  unauthenticated: "chat.fallback.reason.unauthenticatedDescription",
  unavailable: "chat.fallback.reason.unavailableDescription",
};

const AI_FALLBACK_INTENT = "ai-fallback";

const ACTION_BUTTON_CLASS = "max-w-full min-w-0 whitespace-normal text-left";

/**
 * Dual-path degradation panel (interface-roadmap R2 ③).
 *
 * Shown when the AI path fails (stream failure / connection loss). The user's
 * input is never lost: it is prefilled into the manual /catalog-search URL
 * (interface-roadmap R2 ① — AI→manual prefill), proving the product promise
 * that every AI path can degrade to an auditable manual path.
 *
 * Action buttons use short labels (the query stays in the URL) so long English
 * questions do not overflow a ~390px viewport. Industry hallmark chips belong
 * on the metalcraft pack, not the default enterprise-mau Ask fallback.
 */
export function AiFallbackPanel({
  query,
  types = ["API", "Dataset"],
  reason = "error",
  requestId,
  onRetry,
  packId,
  journeyTask,
}: AiFallbackPanelProps) {
  const { t } = useI18n();
  const location = useLocation();
  const root = useRouteLoaderData("root") as
    { demoLoginEnabled?: boolean } | undefined;
  const trimmed = query.trim();
  const catalogFallback = resolveCatalogFallbackFromQuery({
    query: trimmed,
    packId,
    journeyTask,
  });
  const inferred = inferIndustryFacetsFromText(trimmed);
  const fallbackIntent: CatalogSearchUrlParams = {
    intent: AI_FALLBACK_INTENT,
    q: catalogFallback.q,
    material: inferred.material,
    standard: inferred.standard,
    productType: inferred.productType,
    auctionEligible: inferred.auctionEligible,
    pack: catalogFallback.pack,
    task: catalogFallback.task,
  };
  const catalogQ = catalogFallback.q;
  const loginHref = root?.demoLoginEnabled
    ? loginPath(`${location.pathname}${location.search}`)
    : null;

  return (
    <Panel data-testid="ai-fallback-panel" data-fallback-reason={reason}>
      <Stack gap="lg">
        <header className="space-y-space-8">
          <p className="text-type-12 font-medium uppercase tracking-wide text-muted-foreground">
            {t("chat.fallback.eyebrow")}
          </p>
          <h2 className="font-display text-type-20 font-medium tracking-tight text-foreground">
            {t(REASON_TITLE[reason])}
          </h2>
          <p className="max-w-2xl text-type-14 text-muted-foreground">
            {t(REASON_DESCRIPTION[reason])}
          </p>
          {requestId ? <ChatRequestIdCopy requestId={requestId} /> : null}
        </header>
        {onRetry && reason === "timeout" ? (
          <div>
            <Button
              type="button"
              size="sm"
              data-testid="chat-retry-ai"
              onClick={onRetry}
            >
              {t("chat.retry")}
            </Button>
          </div>
        ) : null}
        {reason === "unauthenticated" && loginHref ? (
          <div>
            <Button asChild size="sm">
              <Link to={loginHref} data-testid="demo-login-chat-cta">
                {t("chat.fallback.login")}
              </Link>
            </Button>
          </div>
        ) : null}
        <div>
          <p className="mb-space-8 text-type-12 font-medium text-muted-foreground">
            {t("chat.fallback.section.primary")}
          </p>
          <div className="flex max-w-full flex-wrap items-stretch gap-space-8">
            <Button asChild size="sm" className={ACTION_BUTTON_CLASS}>
              <Link
                to={buildCatalogSearchUrl(fallbackIntent)}
                data-testid="ai-fallback-takeover"
              >
                {t("chat.fallback.action")}
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className={ACTION_BUTTON_CLASS}
            >
              <Link
                to={buildMetadataSearchUrl({ q: catalogQ, ...fallbackIntent })}
                data-testid="ai-fallback-metadata"
              >
                {t("chat.fallback.metadata")}
              </Link>
            </Button>
          </div>
        </div>
        {reason === "unauthenticated" || reason === "unavailable" ? null : (
          <div>
            <p className="mb-space-8 text-type-12 font-medium text-muted-foreground">
              {t("chat.fallback.section.filters")}
            </p>
            <div className="flex max-w-full flex-wrap items-center gap-space-8">
              {types.map((type) => (
                <Button asChild key={type} variant="outline" size="sm">
                  <Link
                    to={buildCatalogSearchUrl({
                      ...fallbackIntent,
                      type,
                    })}
                    data-testid={`ai-fallback-type-${type}`}
                  >
                    {type}
                  </Link>
                </Button>
              ))}
            </div>
          </div>
        )}
      </Stack>
    </Panel>
  );
}
