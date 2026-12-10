import type { LoaderFunctionArgs } from "react-router";

import { getLocale } from "~/shared/i18n";
import {
  getReleaseNoteByVersion,
  getReleaseNotes,
} from "~/shared/release-notes.server";

/**
 * GET /api/release-notes
 * Returns all release notes as JSON for AI context or external consumers.
 * GET /api/release-notes?version=1.0.0 returns a single version.
 */
export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const version = url.searchParams.get("version");
  const locale = url.searchParams.get("locale") ?? (await getLocale(request));

  if (version) {
    const note = getReleaseNoteByVersion(version, locale);
    if (!note) {
      return Response.json({ error: "Not found", version }, { status: 404 });
    }
    return Response.json(note, {
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const notes = getReleaseNotes(locale);
  return Response.json(
    { releases: notes },
    {
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    }
  );
}
