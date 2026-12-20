import { redirect } from "react-router";

import { readLocaleCookie } from "~/shared/i18n/server";
import {
  isChineseMarketingPath,
  localizedMarketingPath,
} from "~/shared/locale-path";

/**
 * `/` and `/about` stay Traditional Chinese unless the visitor already chose English.
 * English home links should target `/en`; this redirect covers any remaining `/` link.
 */
export async function redirectChineseMarketingPathWhenEnglish(
  request: Request
): Promise<Response | null> {
  const url = new URL(request.url);
  if (!isChineseMarketingPath(url.pathname)) return null;
  const cookieLocale = await readLocaleCookie(request.headers.get("Cookie"));
  if (cookieLocale !== "en") return null;
  const next = `${localizedMarketingPath(url.pathname, "en")}${url.search}`;
  return redirect(next);
}
