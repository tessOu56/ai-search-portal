/**
 * Test-Worker demo login. Mints a signed portal_session cookie for a
 * configured role without sending API tokens to the browser.
 * Disabled unless DEMO_LOGIN_ENABLED is a truthy string (true/1/yes/on).
 */

import type { AuthRole, Principal } from "@ai-search-portal/contracts";

import {
  adminTokenConfigured,
  configuredPrincipals,
  sessionClearCookie,
  sessionCookieValue,
  sessionSetCookie,
} from "~/services/auth.server";

const TRUTHY = new Set(["1", "true", "yes", "on"]);

export const DEMO_LOGIN_ROLES = ["requester", "reviewer", "admin"] as const;
export type DemoLoginRole = (typeof DEMO_LOGIN_ROLES)[number];

export function isDemoLoginEnabled(): boolean {
  const raw = process.env.DEMO_LOGIN_ENABLED?.trim().toLowerCase();
  return Boolean(raw && TRUTHY.has(raw));
}

/** True only when a visitor can actually mint a demo session. */
export function isDemoLoginAvailable(): boolean {
  return (
    isDemoLoginEnabled() &&
    adminTokenConfigured() &&
    configuredDemoRoles().length > 0
  );
}

export function isDemoLoginRole(value: string): value is DemoLoginRole {
  return (DEMO_LOGIN_ROLES as readonly string[]).includes(value);
}

export function parseDemoLoginRole(
  value: FormDataEntryValue | null
): DemoLoginRole | undefined {
  return typeof value === "string" && isDemoLoginRole(value)
    ? value
    : undefined;
}

export function principalForDemoRole(role: AuthRole): Principal | undefined {
  for (const row of configuredPrincipals()) {
    if (row.principal.authRole === role) return row.principal;
  }
  return undefined;
}

export function configuredDemoRoles(): DemoLoginRole[] {
  const available = new Set(
    configuredPrincipals().map((row) => row.principal.authRole)
  );
  return DEMO_LOGIN_ROLES.filter((role) => available.has(role));
}

export type DemoLoginMintResult =
  | { ok: true; setCookie: string; principal: Principal }
  | { ok: false; status: 400 | 404 | 503; error: string; code: string };

export function mintDemoSessionCookie(
  role: DemoLoginRole
): DemoLoginMintResult {
  if (!isDemoLoginEnabled()) {
    return {
      ok: false,
      status: 404,
      error: "Demo login is not enabled",
      code: "DEMO_LOGIN_DISABLED",
    };
  }
  if (!adminTokenConfigured()) {
    return {
      ok: false,
      status: 503,
      error: "Admin API token is not configured",
      code: "AUTH_NOT_CONFIGURED",
    };
  }
  const principal = principalForDemoRole(role);
  if (!principal) {
    return {
      ok: false,
      status: 404,
      error: "Demo role is not configured",
      code: "DEMO_ROLE_UNAVAILABLE",
    };
  }
  const cookie = sessionCookieValue(principal);
  if (!cookie) {
    return {
      ok: false,
      status: 503,
      error: "Admin API token is not configured",
      code: "AUTH_NOT_CONFIGURED",
    };
  }
  return { ok: true, setCookie: sessionSetCookie(cookie), principal };
}

export function demoLogoutSetCookie(): string {
  return sessionClearCookie();
}
