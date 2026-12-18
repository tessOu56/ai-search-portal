import { describe, expect, it } from "vitest";

import {
  buildDesktopAllowedOrigins,
  isDesktopNavigationAllowed,
} from "../config/desktop-allowlist.mjs";

describe("desktop allowlist", () => {
  it("allows configured portal origin and blocks unknown hosts", () => {
    const allowed = buildDesktopAllowedOrigins("http://localhost:5173");
    expect(
      isDesktopNavigationAllowed("http://localhost:5173/en/search", allowed)
    ).toBe(true);
    expect(
      isDesktopNavigationAllowed("https://evil.example/phish", allowed)
    ).toBe(false);
  });
});
