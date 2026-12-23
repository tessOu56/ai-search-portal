/// <reference types="vite/client" />

declare const __WORKERS_RUNTIME__: boolean;
declare const __BUILD_COMMIT_SHA__: string;
declare const __DEPLOY_SURFACE__: "test" | "production";

interface ImportMetaEnv {
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_SENTRY_TRACES_SAMPLE_RATE?: string;
  readonly VITE_ANALYTICS_ENABLED?: string;
  readonly VITE_ANALYTICS_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
