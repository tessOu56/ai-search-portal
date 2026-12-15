import type { ActionFunctionArgs } from "react-router";
import { redirect } from "react-router";

import { type Locale, localeCookie } from "~/shared/i18n";
import { localizedMarketingPath } from "~/shared/locale-path";
import {
  safeInternalRedirectPath,
  tryParseRelativeAppPath,
} from "~/shared/utils/safe-url";

const SUPPORTED = ["zh-TW", "en"] as const;

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return redirect("/");
  }
  const form = await request.formData();
  const locale = form.get("locale");
  const nextRaw = form.get("next");
  const nextUrl =
    typeof nextRaw === "string" ? nextRaw : request.headers.get("Referer");
  const origin = new URL(request.url).origin;
  const trimmedNext = typeof nextRaw === "string" ? nextRaw.trim() : "";
  const explicitPath = trimmedNext
    ? tryParseRelativeAppPath(trimmedNext)
    : null;
  const path = explicitPath ?? safeInternalRedirectPath(nextUrl, origin);
  const localeValue = locale as Locale;

  if (
    typeof locale === "string" &&
    SUPPORTED.includes(locale as (typeof SUPPORTED)[number])
  ) {
    const redirectPath = explicitPath
      ? localizedMarketingPath(path, localeValue)
      : path;
    return redirect(redirectPath, {
      headers: {
        "Set-Cookie": await localeCookie.serialize(locale),
      },
    });
  }
  return redirect(path);
}
