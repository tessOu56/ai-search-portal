import { afterEach, describe, expect, it } from "vitest";

import {
  applyTestAuthEnv,
  TEST_ADMIN_TOKEN,
  TEST_REQUESTER_TOKEN,
  TEST_REVIEWER_TOKEN,
} from "~/test/auth-fixtures";

import { SESSION_COOKIE_NAME } from "./auth.server";
import {
  configuredDemoRoles,
  isDemoLoginAvailable,
  isDemoLoginEnabled,
  mintDemoSessionCookie,
  parseDemoLoginRole,
} from "./demo-login.server";

describe("demo login gate", () => {
  afterEach(() => {
    delete process.env.DEMO_LOGIN_ENABLED;
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    applyTestAuthEnv();
  });

  it("is disabled when the env var is unset or not truthy", () => {
    delete process.env.DEMO_LOGIN_ENABLED;
    expect(isDemoLoginEnabled()).toBe(false);
    process.env.DEMO_LOGIN_ENABLED = "false";
    expect(isDemoLoginEnabled()).toBe(false);
    process.env.DEMO_LOGIN_ENABLED = "true";
    expect(isDemoLoginEnabled()).toBe(true);
    process.env.DEMO_LOGIN_ENABLED = "1";
    expect(isDemoLoginEnabled()).toBe(true);
  });

  it("parses only the three demo roles", () => {
    expect(parseDemoLoginRole("requester")).toBe("requester");
    expect(parseDemoLoginRole("reviewer")).toBe("reviewer");
    expect(parseDemoLoginRole("admin")).toBe("admin");
    expect(parseDemoLoginRole("owner")).toBeUndefined();
    expect(parseDemoLoginRole(null)).toBeUndefined();
  });

  it("refuses to mint a cookie when demo login is off", () => {
    delete process.env.DEMO_LOGIN_ENABLED;
    const result = mintDemoSessionCookie("requester");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(404);
    expect(result.code).toBe("DEMO_LOGIN_DISABLED");
  });

  it("mints a session cookie for a configured role without echoing tokens", () => {
    process.env.DEMO_LOGIN_ENABLED = "true";
    const result = mintDemoSessionCookie("requester");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.principal).toEqual({
      id: "principal:requester",
      authRole: "requester",
      opaRole: "analyst",
    });
    expect(result.setCookie.startsWith(`${SESSION_COOKIE_NAME}=`)).toBe(true);
    expect(result.setCookie).toContain("HttpOnly");
    expect(result.setCookie).not.toContain(TEST_REQUESTER_TOKEN);
    expect(result.setCookie).not.toContain(TEST_ADMIN_TOKEN);
    expect(result.setCookie).not.toContain(TEST_REVIEWER_TOKEN);
    expect(JSON.stringify(result)).not.toContain(TEST_REQUESTER_TOKEN);
  });

  it("is unavailable when the flag is on but no role tokens exist", () => {
    process.env.DEMO_LOGIN_ENABLED = "true";
    delete process.env.ADMIN_API_TOKEN;
    delete process.env.REVIEWER_API_TOKEN;
    delete process.env.REQUESTER_API_TOKEN;
    expect(isDemoLoginEnabled()).toBe(true);
    expect(isDemoLoginAvailable()).toBe(false);
  });

  it("is available on a Vercel preview that has demo login but no role tokens", () => {
    process.env.DEMO_LOGIN_ENABLED = "true";
    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    delete process.env.ADMIN_API_TOKEN;
    delete process.env.REVIEWER_API_TOKEN;
    delete process.env.REQUESTER_API_TOKEN;
    expect(isDemoLoginAvailable()).toBe(true);
    expect(configuredDemoRoles()).toEqual(["requester", "reviewer", "admin"]);
    const result = mintDemoSessionCookie("reviewer");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.setCookie).not.toContain("preview-demo-reviewer");
  });

  it("is available on the Vercel Production test alias (preview branch) without role tokens", () => {
    process.env.DEMO_LOGIN_ENABLED = "true";
    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "production";
    delete process.env.ADMIN_API_TOKEN;
    delete process.env.REVIEWER_API_TOKEN;
    delete process.env.REQUESTER_API_TOKEN;
    expect(isDemoLoginAvailable()).toBe(true);
    expect(configuredDemoRoles()).toEqual(["requester", "reviewer", "admin"]);
  });

  it("is available when VERCEL=1 is set even without VERCEL_ENV", () => {
    process.env.DEMO_LOGIN_ENABLED = "true";
    process.env.VERCEL = "1";
    delete process.env.VERCEL_ENV;
    delete process.env.ADMIN_API_TOKEN;
    delete process.env.REVIEWER_API_TOKEN;
    delete process.env.REQUESTER_API_TOKEN;
    expect(isDemoLoginAvailable()).toBe(true);
    expect(configuredDemoRoles()).toEqual(["requester", "reviewer", "admin"]);
  });

  it("lists only roles whose tokens are configured", () => {
    process.env.DEMO_LOGIN_ENABLED = "true";
    expect(configuredDemoRoles()).toEqual(["requester", "reviewer", "admin"]);
    delete process.env.REVIEWER_API_TOKEN;
    expect(configuredDemoRoles()).toEqual(["requester", "admin"]);
  });
});
