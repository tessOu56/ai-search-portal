import { type ComponentProps, lazy, Suspense } from "react";
import { Link } from "react-router";

import { Alert, AlertDescription, AlertTitle } from "~/components/ui/Alert";
import { Button } from "~/components/ui/Button";
import { trackCitationClicked } from "~/lib/analytics/track";
import { useI18n } from "~/shared/i18n/context";
import {
  buildCatalogSearchUrl,
  buildCrossPageContractAttrs,
  buildMetadataSearchUrl,
} from "~/shared/navigation";
import { classifySafeHref } from "~/shared/utils/safe-url";

import { AiCatalogVerdictPanel } from "./AiCatalogVerdictPanel";

const AiFallbackPanel = lazy(async () => {
  const mod = await import("~/components/shared/chat/AiFallbackPanel");
  return { default: mod.AiFallbackPanel };
});

function FallbackPanel(props: ComponentProps<typeof AiFallbackPanel>) {
  return (
    <Suspense fallback={null}>
      <AiFallbackPanel {...props} />
    </Suspense>
  );
}

export type AssistantSource = {
  title: string;
  url: string;
  source?: string;
};

export type AssistantNextAction = {
  label: string;
  href: string;
};

export type AssistantTurnProps = {
  content: string;
  isStreaming?: boolean;
  summary?: string;
  confidence?: number;
  sources?: AssistantSource[];
  nextSteps?: string[];
  nextActions?: AssistantNextAction[];
  query?: string;
  requestId?: string;
  outcome?: "answered" | "no_result" | "timeout" | "related_docs_only";
  catalogContext?: {
    pack?: string;
    task?: string;
    query?: string;
    catalogPrimaryVerdict?: string | null;
  };
  showContinue?: boolean;
  error?: string | null;
  fallbackReason?: import("./AiFallbackPanel").AiFallbackReason;
  onRetry?: () => void;
};

const LOW_CONFIDENCE_THRESHOLD = 0.45;

function inferFallbackReason(
  error: string | null | undefined,
  confidence: number | undefined,
  explicit?: import("./AiFallbackPanel").AiFallbackReason
): import("./AiFallbackPanel").AiFallbackReason | null {
  if (explicit) return explicit;
  if (error) {
    const lower = error.toLowerCase();
    if (lower.includes("guardrail") || lower.includes("policy")) {
      return "guardrail";
    }
    if (lower.includes("timeout") || lower.includes("timed out")) {
      return "timeout";
    }
    if (
      lower.includes("unauthenticated") ||
      lower.includes("sign in") ||
      lower.includes("log in") ||
      lower.includes("示範登入")
    ) {
      return "unauthenticated";
    }
    return "error";
  }
  if (
    confidence !== undefined &&
    confidence >= 0 &&
    confidence < LOW_CONFIDENCE_THRESHOLD
  ) {
    return "low-confidence";
  }
  return null;
}

const CHIP_CLASS =
  "h-auto min-h-8 max-w-full whitespace-normal break-words py-1.5 text-left";

const SOURCE_LINK_CLASS =
  "break-words text-primary underline underline-offset-4 decoration-primary/70 hover:decoration-primary";
const KEY_SOURCES_TITLE = "chat.sources.title";
const DEFAULT_REQUEST_HREF =
  "/metadata/tbl-customer-profile?purpose=marketing&role=analyst";

function EvidenceHeader({
  summary,
  confidence,
}: {
  summary?: string;
  confidence?: number;
}) {
  const { t } = useI18n();
  if (!summary && confidence === undefined) return null;
  return (
    <header className="flex flex-wrap items-baseline gap-space-8">
      {summary ? (
        <p className="text-type-16 text-foreground">{summary}</p>
      ) : null}
      {confidence !== undefined ? (
        <span
          className="rounded-sm border border-border px-space-8 py-space-2 font-mono text-type-12 text-muted-foreground"
          data-testid="chat-sample-response"
        >
          {t("chat.sampleResponse")}
        </span>
      ) : null}
    </header>
  );
}

function StreamBody({
  content,
  isStreaming,
}: {
  content: string;
  isStreaming: boolean;
}) {
  if (!content && !isStreaming) return null;
  return (
    <p className="whitespace-pre-wrap text-type-16 leading-relaxed text-foreground">
      {content}
      {isStreaming ? (
        <span
          data-testid="assistant-stream-cursor"
          className="bg-foreground/70 ml-0.5 inline-block h-[1em] w-px translate-y-0.5 animate-pulse motion-reduce:animate-none"
          aria-hidden
        />
      ) : null}
    </p>
  );
}

function TurnError({
  query,
  error,
  reason = "error",
  requestId,
  onRetry,
  catalogContext,
}: {
  query: string;
  error: string;
  reason?: import("./AiFallbackPanel").AiFallbackReason;
  requestId?: string;
  onRetry?: () => void;
  catalogContext?: AssistantTurnProps["catalogContext"];
}) {
  const { t } = useI18n();
  const fallbackReason =
    reason === "error"
      ? (inferFallbackReason(error, undefined) ?? "error")
      : reason;
  if (fallbackReason === "unauthenticated") {
    // Single prompt with an in-panel login CTA (avoid yellow bar + panel duplicate).
    return (
      <div data-testid="chat-login-required">
        <FallbackPanel
          query={query}
          reason="unauthenticated"
          requestId={requestId}
          packId={catalogContext?.pack}
          journeyTask={catalogContext?.task}
        />
      </div>
    );
  }
  return (
    <>
      <Alert
        role="alert"
        className="border-destructive/20 bg-destructive/5 text-destructive"
      >
        <AlertTitle>{t("chat.error.title")}</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
      <FallbackPanel
        query={query}
        reason={fallbackReason ?? "error"}
        requestId={requestId}
        onRetry={onRetry}
        packId={catalogContext?.pack}
        journeyTask={catalogContext?.task}
      />
    </>
  );
}

function NextSteps({
  steps,
  actions,
}: {
  steps: string[];
  actions: AssistantNextAction[];
}) {
  const { t } = useI18n();
  if (actions.length === 0 && steps.length === 0) return null;
  return (
    <div>
      <h3 className="mb-space-8 text-type-14 font-medium text-foreground">
        {t("chat.next.title")}
      </h3>
      {actions.length > 0 ? (
        <div
          className="flex flex-wrap gap-space-8"
          data-testid="chat-next-actions"
        >
          {actions.map((action, index) => {
            const kind = classifySafeHref(action.href);
            const variant = index === 0 ? "default" : "outline";
            const rank =
              index === 0 ? "primary" : index === 1 ? "secondary" : "more";
            if (kind === "internal") {
              return (
                <Button
                  key={action.href}
                  asChild
                  size="sm"
                  variant={variant}
                  className={CHIP_CLASS}
                >
                  <Link
                    to={action.href}
                    data-testid="chat-next-action"
                    data-rank={rank}
                  >
                    {action.label}
                  </Link>
                </Button>
              );
            }
            if (kind === "external") {
              return (
                <Button
                  key={action.href}
                  asChild
                  size="sm"
                  variant={variant}
                  className={CHIP_CLASS}
                >
                  <a
                    href={action.href}
                    data-testid="chat-next-action"
                    data-rank={rank}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {action.label}
                  </a>
                </Button>
              );
            }
            return (
              <span
                key={action.href}
                data-testid="chat-next-action"
                data-rank={rank}
              >
                {action.label}
              </span>
            );
          })}
        </div>
      ) : (
        <ul className="space-y-space-8 text-type-14 text-muted-foreground">
          {steps.map((step) => (
            <li key={step} className="flex items-start gap-space-8">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SourceLink({
  source,
  index,
}: {
  source: AssistantSource;
  index: number;
}) {
  const { t } = useI18n();
  const sourcesLabel = t(KEY_SOURCES_TITLE);
  const kind = classifySafeHref(source.url);
  const label = `${source.title} (${sourcesLabel})`;
  const onCite =
    kind === "internal" || kind === "external"
      ? () =>
          trackCitationClicked({
            surface: "chat",
            kind,
            index,
          })
      : undefined;
  return (
    <li className="space-y-0.5">
      {kind === "internal" ? (
        <Link
          to={source.url}
          className={SOURCE_LINK_CLASS}
          aria-label={label}
          onClick={onCite}
        >
          {source.title}
        </Link>
      ) : kind === "external" ? (
        <a
          href={source.url}
          className={SOURCE_LINK_CLASS}
          rel="noreferrer noopener"
          target="_blank"
          aria-label={label}
          onClick={onCite}
        >
          {source.title}
        </a>
      ) : (
        <span aria-label={label}>{source.title}</span>
      )}
      {source.source ? (
        <p className="text-type-12 text-muted-foreground">{source.source}</p>
      ) : null}
    </li>
  );
}

function Sources({ sources }: { sources: AssistantSource[] }) {
  const { t } = useI18n();
  if (sources.length === 0) return null;
  return (
    <div>
      <h3 className="mb-space-8 text-type-14 font-medium text-foreground">
        {t(KEY_SOURCES_TITLE)}
      </h3>
      <ul className="space-y-space-8 text-type-14">
        {sources.map((source, index) => (
          <SourceLink key={source.url} source={source} index={index} />
        ))}
      </ul>
    </div>
  );
}

/**
 * Extract search keywords from a natural language query.
 * Used for "Continue in catalog" links to show relevant results.
 */
function extractCatalogKeywords(query: string): string {
  const q = query.toLowerCase();
  // Specific asset/domain keywords take priority
  if (/\borders\b|訂單/.test(q)) return "orders";
  if (/pii|個資|敏感/.test(q)) return "PII";
  if (/customer_profile|顧客|客戶/.test(q)) return "customer_profile";
  if (/lineage|血緣|上游/.test(q)) return "lineage";
  if (/api/i.test(q) && /dataset/i.test(q)) return "API";
  // Fall back to first significant noun phrase
  const words = query
    .replace(/[?？。，,!！]/g, "")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 2 &&
        !/^(the|and|or|is|are|what|how|find|get|show|related|to|about|a|an|in|on|for|with)$/i.test(
          w
        )
    );
  return words.slice(0, 2).join(" ") || query;
}

function ContinueFacets({ query }: { query: string }) {
  const { t } = useI18n();
  const keyword = extractCatalogKeywords(query);
  const keywordQuery = {
    q: keyword,
    intent: "manual" as const,
    ...(keyword === "orders" ? { pack: "metalcraft-studio" } : {}),
  };

  return (
    <div
      className="flex flex-wrap gap-space-8 pt-space-8"
      data-testid="chat-continue-facets"
    >
      <Button asChild variant="outline" size="sm" className={CHIP_CLASS}>
        <Link
          to={buildCatalogSearchUrl(keywordQuery)}
          data-testid="chat-continue-catalog"
        >
          {t("chat.continue.catalog")}
        </Link>
      </Button>
      <Button asChild variant="outline" size="sm" className={CHIP_CLASS}>
        <Link
          to={buildMetadataSearchUrl(keywordQuery)}
          data-testid="chat-continue-metadata"
        >
          {t("chat.continue.metadata")}
        </Link>
      </Button>
      <Button asChild size="sm" className={CHIP_CLASS}>
        <Link to={DEFAULT_REQUEST_HREF} data-testid="chat-continue-request">
          {t("chat.continue.request")}
        </Link>
      </Button>
    </div>
  );
}

/**
 * One assistant turn as a document: summary, streamed body, sources, next steps.
 * Empty evidence is omitted — no waiting cards.
 * Surface: product (chat).
 */
export function AssistantTurn({
  content,
  isStreaming = false,
  summary,
  confidence,
  sources = [],
  nextSteps = [],
  nextActions = [],
  query = "",
  requestId,
  outcome,
  catalogContext,
  showContinue = false,
  error = null,
  fallbackReason,
  onRetry,
}: AssistantTurnProps) {
  const hasNextActions = Boolean(nextActions && nextActions.length > 0);
  // Fixture nextActions already own primary/secondary CTAs — avoid duplicate catalog chips.
  const showContinueRow =
    showContinue &&
    !hasNextActions &&
    !isStreaming &&
    !error &&
    Boolean(query.trim());

  const resolvedFallback = !isStreaming
    ? inferFallbackReason(error, confidence, fallbackReason)
    : null;
  const verdictKind =
    catalogContext?.catalogPrimaryVerdict ??
    (outcome === "related_docs_only" ? "related_docs_only" : null);
  const contractAttrs = buildCrossPageContractAttrs({
    packId: catalogContext?.pack,
    purpose: "ai-qa",
    resultState:
      outcome === "timeout"
        ? "timeout"
        : verdictKind === "related_docs_only"
          ? "related_docs_only"
          : outcome === "no_result"
            ? "empty"
            : "accessible",
  });

  return (
    <article
      data-testid="assistant-turn"
      data-chat-outcome={outcome}
      {...contractAttrs}
      className="w-full max-w-3xl space-y-space-16"
    >
      {requestId && outcome === "answered" ? (
        <span className="sr-only" data-testid="chat-request-id">
          {requestId}
        </span>
      ) : null}
      <EvidenceHeader summary={summary} confidence={confidence} />
      <StreamBody content={content} isStreaming={isStreaming} />
      {error ? (
        <TurnError
          query={query}
          error={error}
          reason={
            fallbackReason ?? inferFallbackReason(error, confidence) ?? "error"
          }
          requestId={requestId}
          onRetry={onRetry}
          catalogContext={catalogContext}
        />
      ) : null}
      {!error && resolvedFallback ? (
        <FallbackPanel
          query={query}
          reason={resolvedFallback}
          requestId={requestId}
          onRetry={onRetry}
          packId={catalogContext?.pack}
          journeyTask={catalogContext?.task}
        />
      ) : null}
      {!isStreaming && !error && verdictKind === "related_docs_only" ? (
        <AiCatalogVerdictPanel
          verdict="related_docs_only"
          query={catalogContext?.query ?? query}
          packId={catalogContext?.pack}
          task={catalogContext?.task}
        />
      ) : null}
      {!isStreaming ? (
        <NextSteps steps={nextSteps} actions={nextActions} />
      ) : null}
      {!isStreaming ? <Sources sources={sources} /> : null}
      {showContinueRow ? <ContinueFacets query={query} /> : null}
    </article>
  );
}
