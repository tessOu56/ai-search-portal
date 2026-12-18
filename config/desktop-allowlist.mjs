/**
 * Electron navigation allowlist derived from deployment URL config.
 */

import { AI_SEARCH_BASE_URL, PORTAL_APP_URL } from "./deployment-urls.mjs";

/** @param {string} baseUrl */
function originOf(baseUrl) {
  return new URL(baseUrl).origin;
}

/**
 * @param {string} [portalAppUrl]
 */
export function buildDesktopAllowedOrigins(portalAppUrl = PORTAL_APP_URL) {
  const origins = new Set([
    originOf(portalAppUrl),
    originOf(AI_SEARCH_BASE_URL),
    "file:",
  ]);
  return [...origins];
}

/**
 * @param {string} targetUrl
 * @param {readonly string[]} allowedOrigins
 */
export function isDesktopNavigationAllowed(targetUrl, allowedOrigins) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return false;
  }
  if (parsed.protocol === "file:") return true;
  return allowedOrigins.includes(parsed.origin);
}