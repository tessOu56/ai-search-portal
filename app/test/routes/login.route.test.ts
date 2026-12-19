import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { action, loader } from "~/routes/login";
import { SESSION_COOKIE_NAME } from "~/services/auth.server";
import {
  applyTestAuthEnv,
  TEST_ADMIN_TOKEN,
  TEST_REQUESTER_TOKEN,
  TEST_REVIEWER_TOKEN,
} from "~/test/auth-fixtures";

function args(request: Request): ActionFunctionArgs & LoaderFunctionArgs {
  return { request, params: {}, context: {} } as ActionFunctionArgs &
    LoaderFunctionArgs;
}

async function postLogin(body: Record<string, string>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(body)) form.set(key, value);
  return await action(
    args(
      new Request("http://localhost/login", {
        method: "POST",
        body: form,
      })
    )
  );
}

describe("/login demo route", () => {
  const previous = process.env.DEMO_LOGIN_ENABLED;

  beforeEach(() => {
    applyTestAuthEnv();
    process.env.DEMO_LOGIN_ENABLED = "true";
  });

  afterEach(() => {
    delete process.env.VERCEL_ENV;
    applyTestAuthEnv();
    if (previous === undefined) delete process.env.DEMO_LOGIN_ENABLED;
    else process.env.DEMO_LOGIN_ENABLED = previous;
  });

  it("returns 404 from the loader when demo login is disabled", async () => {
    delete process.env.DEMO_LOGIN_ENABLED;
    await expect(
      loader(args(new Request("http://localhost/login")))
    ).rejects.toMatchObject({ status: 404 });
  });

  it("keeps the login page reachable when demo roles are not configured", async () => {
    delete process.env.ADMIN_API_TOKEN;
    delete process.env.REVIEWER_API_TOKEN;
    delete process.env.REQUESTER_API_TOKEN;
    const data = await loader(args(new Request("http://localhost/login")));
    expect(data.loginAvailable).toBe(false);
    expect(data.availableRoles).toEqual([]);
  });

  it("opens demo roles on a Vercel preview that has no role tokens", async () => {
    process.env.VERCEL_ENV = "preview";
    delete process.env.ADMIN_API_TOKEN;
    delete process.env.REVIEWER_API_TOKEN;
    delete process.env.REQUESTER_API_TOKEN;
    const data = await loader(args(new Request("http://localhost/login")));
    expect(data.loginAvailable).toBe(true);
    expect(data.availableRoles).toEqual(["requester", "reviewer", "admin"]);
  });

  it("mints a requester session cookie without leaking tokens", async () => {
    const response = await postLogin({ intent: "enter", role: "requester" });
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/");
    const cookie = response.headers.get("Set-Cookie") ?? "";
    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(cookie.toLowerCase()).toContain("httponly");
    const leaked = [
      TEST_REQUESTER_TOKEN,
      TEST_REVIEWER_TOKEN,
      TEST_ADMIN_TOKEN,
    ];
    const body = await response.text();
    const haystack = `${cookie}\n${body}\n${JSON.stringify([...response.headers])}`;
    for (const token of leaked) {
      expect(haystack).not.toContain(token);
    }
  });

  it("lands reviewer and admin on governance views when next is absent", async () => {
    const reviewer = await postLogin({ intent: "enter", role: "reviewer" });
    expect(reviewer.headers.get("Location")).toBe(
      "/access-requests/review?sessionRole=owner"
    );
    const admin = await postLogin({ intent: "enter", role: "admin" });
    expect(admin.headers.get("Location")).toBe("/access-requests/audit");
  });

  it("rejects an invalid role", async () => {
    const response = await postLogin({ intent: "enter", role: "superuser" });
    expect(response.status).toBe(400);
  });

  it("clears the session cookie on logout and honors a safe next path", async () => {
    const response = await postLogin({
      intent: "logout",
      next: "/catalog-search?q=pii",
    });
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/catalog-search?q=pii");
    expect(response.headers.get("Set-Cookie") ?? "").toContain(
      `${SESSION_COOKIE_NAME}=;`
    );
  });

  it("rejects an open-redirect next on enter", async () => {
    const response = await postLogin({
      intent: "enter",
      role: "requester",
      next: "https://evil.example/phish",
    });
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/");
    expect(response.headers.get("Set-Cookie") ?? "").toContain(
      `${SESSION_COOKIE_NAME}=`
    );
  });
});
