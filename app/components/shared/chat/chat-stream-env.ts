const DEFAULT_CHAT_STREAM_TIMEOUT_MS = 45_000;

type ViteImportMeta = ImportMeta & {
  env?: {
    VITE_CHAT_STREAM_TIMEOUT_MS?: string;
  };
};

function readMetaEnv(): string | undefined {
  if (typeof import.meta === "undefined") return undefined;
  return (import.meta as ViteImportMeta).env?.VITE_CHAT_STREAM_TIMEOUT_MS;
}

/** Client-side SSE wait before showing the timeout fallback panel. */
export function readChatStreamTimeoutMs(): number {
  const raw =
    readMetaEnv() ??
    (typeof process !== "undefined"
      ? process.env.VITE_CHAT_STREAM_TIMEOUT_MS
      : undefined);
  if (!raw?.trim()) return DEFAULT_CHAT_STREAM_TIMEOUT_MS;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1_000) return DEFAULT_CHAT_STREAM_TIMEOUT_MS;
  return Math.min(n, 120_000);
}
