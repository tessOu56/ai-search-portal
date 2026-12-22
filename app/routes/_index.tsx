import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import type {
  LinksFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { useLoaderData, useRouteError, useSearchParams } from "react-router";

import { ErrorBoundaryFallback } from "~/components/app/errorboundary";
import { HomeIntro } from "~/components/app/home/HomeIntro";
import { HomeLanding } from "~/components/app/home/HomeLanding";
import { WorkspaceChatView } from "~/components/app/workspace/WorkspaceChatView";
import { WorkspaceFooter } from "~/components/app/workspace/WorkspaceFooter";
import { buildMarketingSeo } from "~/features/home/home-seo.server";
import { HOME_FONT_PRELOADS } from "~/lib/fonts";
import { ASK_HOME_RESET_EVENT } from "~/lib/workspace-mode";
import { listAccessApplicationsAsync } from "~/services/access-request-store.server";
import { authenticateRequest } from "~/services/auth.server";
import {
  getMetadataAsset,
  listMetadataAssets,
} from "~/services/metadata.server";
import { runWithPreviewGovernance } from "~/services/preview-governance-journal.server";
import { getLocale } from "~/shared/i18n";
import { useI18n } from "~/shared/i18n/context";
import { isEnglishMarketingPath } from "~/shared/locale-path";
import { redirectChineseMarketingPathWhenEnglish } from "~/shared/locale-redirect.server";
import { buildSeoMeta, getSeoFromLoader } from "~/shared/seo";
import { SITE_NAME } from "~/shared/site-brand";
import { getRouteErrorDisplay } from "~/shared/utils/errors";
import { localizedAssetName } from "~/shared/utils/localized-asset-name";

const DashboardView = lazy(async () => {
  const mod = await import("~/components/app/workspace/DashboardView");
  return { default: mod.DashboardView };
});

export const links: LinksFunction = () => [...HOME_FONT_PRELOADS];

function RouteFallback({ label }: { label: string }) {
  return (
    <div
      className="flex min-h-0 flex-1 items-center justify-center p-space-32 text-type-14 text-muted-foreground"
      role="status"
    >
      {label}
    </div>
  );
}

export const loader = async ({ request, context }: LoaderFunctionArgs) => {
  return runWithPreviewGovernance(request, context, () =>
    loadHome(request, context)
  );
};

async function loadHome(request: Request, context: unknown) {
  const englishRedirect =
    await redirectChineseMarketingPathWhenEnglish(request);
  if (englishRedirect) return englishRedirect;
  const locale = await getLocale(request);
  const pathname = new URL(request.url).pathname;
  const marketingPath = isEnglishMarketingPath(pathname) ? "/en" : "/";
  const marketing = buildMarketingSeo(request, {
    locale,
    pathname: marketingPath,
  });
  const auth = authenticateRequest(request);
  let pendingCount = 0;
  let pendingKind: "mine" | "queue" | "none" = "none";
  if (auth.ok) {
    if (auth.user.authRole === "requester") {
      const mine = await listAccessApplicationsAsync(
        { pendingOnly: true, requesterId: auth.user.id },
        context
      );
      pendingCount = mine.length;
      pendingKind = "mine";
    } else if (
      auth.user.authRole === "reviewer" ||
      auth.user.authRole === "admin"
    ) {
      const queue = await listAccessApplicationsAsync(
        { pendingOnly: true },
        context
      );
      pendingCount = queue.length;
      pendingKind = "queue";
    }
  }
  const suggestedAssets = listMetadataAssets({ packId: "metalcraft-studio" })
    .data.slice(0, 3)
    .map((asset) => ({
      id: asset.id,
      name: localizedAssetName(
        {
          name: asset.name,
          aggregateCatalogProfile: getMetadataAsset(
            asset.id,
            "metalcraft-studio"
          )?.aggregateCatalogProfile,
        },
        locale
      ),
      href: `/metadata/${asset.id}?pack=metalcraft-studio&purpose=analytics&role=analyst`,
      classification: asset.classification,
    }));
  return {
    ...marketing,
    pendingCount,
    pendingKind,
    suggestedAssets,
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const seo = getSeoFromLoader(data);
  const metaTags = buildSeoMeta({
    title: seo.title,
    description: seo.description,
    canonical: seo.canonical,
    image: seo.image,
    imageAlt: `${SITE_NAME} — ${seo.description}`,
    locale: seo.locale,
    localeAlternates: seo.localeAlternates ?? [],
    hreflang: seo.hreflang ?? [],
    type: "website",
  });
  const jsonLdTags = seo.structuredData.map((obj) => ({
    "script:ld+json": obj,
  }));
  return [...metaTags, ...jsonLdTags];
};

function Atmosphere() {
  return (
    <div
      className="eds-atmosphere eds-atmosphere--home-span pointer-events-none absolute inset-x-0 top-0 -z-10"
      aria-hidden
    >
      <div className="eds-atmosphere-layer eds-atmosphere-layer--canvas" />
      <div className="eds-atmosphere-layer eds-atmosphere-layer--glow eds-atmosphere-layer--glow-soft" />
      <div className="eds-atmosphere-layer eds-atmosphere-layer--leak" />
      <div className="eds-atmosphere-layer eds-atmosphere-layer--veil" />
    </div>
  );
}

export default function Index() {
  const { t } = useI18n();
  const { pendingCount, pendingKind, suggestedAssets } =
    useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get("view");
  const view =
    viewParam === "dashboard" || viewParam === "saas" ? "dashboard" : "chat";
  const askRaw = searchParams.get("q")?.trim();
  const askParam = askRaw && askRaw.length > 0 ? askRaw : null;
  const [conversationActive, setConversationActive] = useState(
    () => view === "chat" && Boolean(askParam)
  );
  const [pendingQuery, setPendingQuery] = useState<string | null>(() =>
    view === "chat" ? askParam : null
  );

  useEffect(() => {
    if (view !== "chat" || !askParam) return;
    setPendingQuery(askParam);
    setConversationActive(true);
  }, [askParam, view]);

  const onAsk = useCallback(
    (query: string) => {
      setPendingQuery(query);
      setConversationActive(true);
      // Write the query to URL so it survives a login redirect
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("q", query);
          next.delete("view");
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const onNewConversation = useCallback(() => {
    setConversationActive(false);
    setPendingQuery(null);
    if (searchParams.has("q") || searchParams.has("view")) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("q");
          next.delete("view");
          return next;
        },
        { replace: true }
      );
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const onReset = () => onNewConversation();
    window.addEventListener(ASK_HOME_RESET_EVENT, onReset);
    return () => window.removeEventListener(ASK_HOME_RESET_EVENT, onReset);
  }, [onNewConversation]);

  if (view === "dashboard") {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <Atmosphere />
        <Suspense fallback={<RouteFallback label={t("results.loading")} />}>
          <DashboardView />
        </Suspense>
      </div>
    );
  }

  if (!conversationActive) {
    return (
      <div className="relative">
        <Atmosphere />
        <HomeLanding
          onAsk={onAsk}
          pendingCount={pendingCount}
          pendingKind={pendingKind}
          suggestedAssets={suggestedAssets}
        />
        <HomeIntro />
        <WorkspaceFooter />
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      data-testid="conversation-shell"
    >
      <Atmosphere />
      <WorkspaceChatView
        pendingQuery={pendingQuery}
        onNewConversation={onNewConversation}
      />
    </div>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const { locale } = useI18n();
  const { title, message, statusCode } = getRouteErrorDisplay(error, locale);
  return (
    <ErrorBoundaryFallback
      title={title}
      message={message}
      statusCode={statusCode}
    />
  );
}
