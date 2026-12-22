import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLocation, useSearchParams } from "react-router";

import {
  localizeOverviewReturnHref,
  nextLastOverviewHref,
  overviewHomeHref,
  readLastOverviewPath,
  serializeOverviewHref,
  type WorkspaceMode,
  workspaceModeFromLocation,
  writeLastOverviewPath,
} from "~/lib/workspace-mode";
import { useI18n } from "~/shared/i18n/context";

type WorkspaceSessionValue = {
  mode: WorkspaceMode;
  lastOverviewHref: string;
  overviewReturnHref: string;
  rememberCurrentIfOverview: () => void;
};

const WorkspaceSessionContext = createContext<WorkspaceSessionValue | null>(
  null
);

/**
 * Session SSOT for the last Overview location.
 * Survives Ask landing, ?q= entry, and the in-memory conversation shell.
 */
export function WorkspaceSessionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { pathname, search } = useLocation();
  const [searchParams] = useSearchParams();
  const { locale } = useI18n();
  const mode = workspaceModeFromLocation(pathname, searchParams);
  const [lastOverviewHref, setLastOverviewHref] = useState(() =>
    overviewHomeHref(locale)
  );

  const persistOverview = useCallback(
    (nextPathname: string, nextSearch: string) => {
      const href = serializeOverviewHref(nextPathname, nextSearch);
      setLastOverviewHref(href);
      writeLastOverviewPath(nextPathname, nextSearch);
    },
    []
  );

  useEffect(() => {
    setLastOverviewHref(
      localizeOverviewReturnHref(readLastOverviewPath(), locale)
    );
  }, [locale]);

  useEffect(() => {
    if (mode !== "overview") return;
    persistOverview(pathname, search);
  }, [mode, pathname, persistOverview, search]);

  const rememberCurrentIfOverview = useCallback(() => {
    if (mode !== "overview") return;
    persistOverview(pathname, search);
  }, [mode, pathname, persistOverview, search]);

  const overviewReturnHref = localizeOverviewReturnHref(
    nextLastOverviewHref(mode, pathname, search, lastOverviewHref),
    locale
  );

  const value = useMemo(
    () => ({
      mode,
      lastOverviewHref,
      overviewReturnHref,
      rememberCurrentIfOverview,
    }),
    [lastOverviewHref, mode, overviewReturnHref, rememberCurrentIfOverview]
  );

  return (
    <WorkspaceSessionContext.Provider value={value}>
      {children}
    </WorkspaceSessionContext.Provider>
  );
}

export function useWorkspaceSession(): WorkspaceSessionValue {
  const ctx = useContext(WorkspaceSessionContext);
  if (!ctx) {
    throw new Error(
      "useWorkspaceSession must be used within WorkspaceSessionProvider"
    );
  }
  return ctx;
}
