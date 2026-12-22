import type { Locale } from "~/shared/i18n";

/** Catalog query that opens the daily-orders journey in the page language. */
export function dailyOrdersSearchQuery(locale: Locale): string {
  return locale === "en" ? "daily orders" : "每日訂單";
}
