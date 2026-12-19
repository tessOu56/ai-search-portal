/**
 * Vercel preview has no D1 and a read-only filesystem, so the in-memory
 * governance store disappears on the next isolate. This signed cookie journal
 * carries request and audit deltas for that browser only.
 *
 * Cloudflare production keeps D1. Local Node keeps process memory. The journal
 * stays off unless VERCEL=1 or PREVIEW_GOVERNANCE_JOURNAL=1.
 */

import { createHmac } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

import {
  accessApplicationSchema,
  auditEventSchema,
} from "@ai-search-portal/contracts";
import { data, type UNSAFE_DataWithResponseInit } from "react-router";
import { z } from "zod";

import {
  getD1FromContext,
  GOVERNANCE_SEED_APPLICATIONS,
  hydrateInMemoryAccessApplications,
  snapshotInMemoryAccessApplications,
} from "~/services/access-request-store.server";
import {
  replaceAuditMemory,
  snapshotAuditMemory,
} from "~/services/audit-log.server";
import {
  readCookie,
  secureCompare,
  sessionSigningSecret,
} from "~/services/auth.server";

export const PREVIEW_GOVERNANCE_COOKIE = "portal_gov_journal";

const JOURNAL_TTL_SEC = 8 * 60 * 60;
const MAX_COOKIE_CHARS = 3800;

const journalSchema = z.object({
  v: z.literal(1),
  apps: z.array(accessApplicationSchema),
  audit: z.array(auditEventSchema),
});

type GovernanceJournal = z.infer<typeof journalSchema>;

let journalChain: Promise<void> = Promise.resolve();

function previewJournalEnabled(context: unknown): boolean {
  if (getD1FromContext(context)) return false;
  if (!sessionSigningSecret()) return false;
  return (
    process.env.VERCEL === "1" ||
    process.env.PREVIEW_GOVERNANCE_JOURNAL === "1"
  );
}

function signBody(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

function encodeJournal(journal: GovernanceJournal): string | null {
  const secret = sessionSigningSecret();
  if (!secret) return null;
  const packed = gzipSync(Buffer.from(JSON.stringify(journal), "utf8")).toString(
    "base64url"
  );
  return `${packed}.${signBody(packed, secret)}`;
}

function decodeJournal(raw: string): GovernanceJournal | null {
  const secret = sessionSigningSecret();
  if (!secret || !raw || raw.length > MAX_COOKIE_CHARS) return null;
  const sep = raw.lastIndexOf(".");
  if (sep <= 0) return null;
  const packed = raw.slice(0, sep);
  const mac = raw.slice(sep + 1);
  if (!packed || !mac) return null;
  if (!secureCompare(mac, signBody(packed, secret))) return null;
  try {
    const json = gunzipSync(Buffer.from(packed, "base64url")).toString("utf8");
    const parsed = journalSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function seedFingerprint(row: (typeof GOVERNANCE_SEED_APPLICATIONS)[number]) {
  return JSON.stringify(row);
}

function applicationDeltas() {
  const seedById = new Map(
    GOVERNANCE_SEED_APPLICATIONS.map((row) => [row.id, seedFingerprint(row)])
  );
  return snapshotInMemoryAccessApplications().filter((row) => {
    const seed = seedById.get(row.id);
    return seed === undefined || seed !== JSON.stringify(row);
  });
}

function currentJournal(): GovernanceJournal {
  return {
    v: 1,
    apps: applicationDeltas(),
    audit: snapshotAuditMemory(),
  };
}

function journalIsEmpty(journal: GovernanceJournal): boolean {
  return journal.apps.length === 0 && journal.audit.length === 0;
}

function fitJournal(journal: GovernanceJournal): GovernanceJournal {
  let next = journal;
  while (next.audit.length > 0) {
    const encoded = encodeJournal(next);
    if (encoded && encoded.length <= MAX_COOKIE_CHARS) return next;
    next = { ...next, audit: next.audit.slice(1) };
  }
  return next;
}

function journalSetCookie(value: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${PREVIEW_GOVERNANCE_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${JOURNAL_TTL_SEC}${secure}`;
}

function journalClearCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${PREVIEW_GOVERNANCE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function hydrateFromRequest(request: Request): void {
  const raw = readCookie(
    request.headers.get("Cookie"),
    PREVIEW_GOVERNANCE_COOKIE
  );
  const journal = raw ? decodeJournal(raw) : null;
  hydrateInMemoryAccessApplications(journal?.apps ?? []);
  replaceAuditMemory(journal?.audit ?? []);
}

function cookieForCurrentState(request: Request): string | undefined {
  const fitted = fitJournal(currentJournal());
  const hadCookie = Boolean(
    readCookie(request.headers.get("Cookie"), PREVIEW_GOVERNANCE_COOKIE)
  );
  if (journalIsEmpty(fitted)) {
    return hadCookie ? journalClearCookie() : undefined;
  }
  const encoded = encodeJournal(fitted);
  if (!encoded || encoded.length > MAX_COOKIE_CHARS) return undefined;
  return journalSetCookie(encoded);
}

function isDataResult(
  value: unknown
): value is UNSAFE_DataWithResponseInit<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    (value as { type?: unknown }).type === "DataWithResponseInit" &&
    "data" in value
  );
}

function withSetCookie<T>(result: T, cookie: string | undefined): T {
  if (!cookie) return result;
  if (result instanceof Response) {
    const headers = new Headers(result.headers);
    headers.append("Set-Cookie", cookie);
    return new Response(result.body, {
      status: result.status,
      statusText: result.statusText,
      headers,
    }) as T;
  }
  if (isDataResult(result)) {
    const headers = new Headers(result.init?.headers);
    headers.append("Set-Cookie", cookie);
    return data(result.data, { ...result.init, headers }) as T;
  }
  return data(result, { headers: { "Set-Cookie": cookie } }) as T;
}

async function withJournalLock<T>(run: () => Promise<T>): Promise<T> {
  let release: () => void = () => undefined;
  const previous = journalChain;
  journalChain = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    return await run();
  } finally {
    release();
  }
}

/**
 * Hydrate preview governance state from the request cookie, run the handler,
 * and attach an updated journal cookie when the demo state changed.
 */
export async function runWithPreviewGovernance<T>(
  request: Request,
  context: unknown,
  run: () => T | Promise<T>
): Promise<T> {
  if (!previewJournalEnabled(context)) return await run();

  return withJournalLock(async () => {
    hydrateFromRequest(request);
    try {
      const result = await run();
      return withSetCookie(result, cookieForCurrentState(request));
    } catch (error) {
      if (error instanceof Response) {
        throw withSetCookie(error, cookieForCurrentState(request));
      }
      throw error;
    }
  });
}
