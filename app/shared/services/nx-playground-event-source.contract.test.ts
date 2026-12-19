import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  buildNxPlaygroundEventPortalPath,
  NX_PLAYGROUND_EVENT_SOURCE_ACCEPTANCE_ID,
  NX_PLAYGROUND_MUSEUM_COLLECTOR_IDS,
  parseNxPlaygroundEventSourcesFile,
  resolveNxPlaygroundOfficialUrl,
  sanitizeNxPlaygroundEventId,
} from "@ai-search-portal/contracts";
import { describe, expect, it } from "vitest";

import { resolveNxPlaygroundEventCollector } from "./nx-playground-event-sources.server";

const JSON_PATH = join(
  process.cwd(),
  "content/context-packs/ecosystem-glossary/nx-playground-event-sources.json"
);

const MUSEUM_EXPECTATIONS = [
  {
    id: "tfam-official",
    displayNameEn: "Taipei Fine Arts Museum",
    displayNameZh: "臺北市立美術館",
    officialVenueUrl: "https://www.tfam.museum/",
    allowedOfficialHosts: ["www.tfam.museum", "tfam.museum"],
  },
  {
    id: "nact-tokyo",
    displayNameEn: "The National Art Center, Tokyo",
    displayNameZh: "國立新美術館",
    officialVenueUrl: "https://www.nact.jp/",
    allowedOfficialHosts: ["www.nact.jp", "nact.jp"],
  },
  {
    id: "huashan1914",
    displayNameEn: "Huashan 1914 Creative Park",
    displayNameZh: "華山1914文創園區",
    officialVenueUrl: "https://www.huashan1914.com/",
    allowedOfficialHosts: ["www.huashan1914.com", "huashan1914.com"],
  },
  {
    id: "songshanculturalpark",
    displayNameEn: "Songshan Cultural and Creative Park",
    displayNameZh: "松山文創園區",
    officialVenueUrl: "https://www.songshanculturalpark.org/",
    allowedOfficialHosts: [
      "www.songshanculturalpark.org",
      "songshanculturalpark.org",
    ],
  },
  {
    id: "mori-art-museum",
    displayNameEn: "Mori Art Museum",
    displayNameZh: "森美術館",
    officialVenueUrl: "https://www.mori.art.museum/",
    allowedOfficialHosts: ["www.mori.art.museum", "mori.art.museum"],
  },
  {
    id: "teien-art-museum",
    displayNameEn: "Tokyo Metropolitan Teien Art Museum",
    displayNameZh: "東京都庭園美術館",
    officialVenueUrl: "https://www.teien-art-museum.ne.jp/",
    allowedOfficialHosts: [
      "www.teien-art-museum.ne.jp",
      "teien-art-museum.ne.jp",
    ],
  },
  {
    id: "mot-tokyo",
    displayNameEn: "Museum of Contemporary Art Tokyo",
    displayNameZh: "東京都現代美術館",
    officialVenueUrl: "https://www.mot-art-museum.jp/",
    allowedOfficialHosts: ["www.mot-art-museum.jp", "mot-art-museum.jp"],
  },
  {
    id: "2121-design-sight",
    displayNameEn: "21_21 DESIGN SIGHT",
    displayNameZh: "21_21 DESIGN SIGHT",
    officialVenueUrl: "https://www.2121designsight.jp/",
    allowedOfficialHosts: ["www.2121designsight.jp", "2121designsight.jp"],
  },
] as const;

describe("nx-playground event source contract + JSON", () => {
  const file = parseNxPlaygroundEventSourcesFile(
    JSON.parse(readFileSync(JSON_PATH, "utf8"))
  );

  it("parses exactly eight museum collectors", () => {
    expect(file.collectors).toHaveLength(8);
    expect(file.collectors.map((c) => c.id).sort()).toEqual(
      [...NX_PLAYGROUND_MUSEUM_COLLECTOR_IDS].sort()
    );
  });

  it.each(MUSEUM_EXPECTATIONS)(
    "collector $id has accurate venue metadata",
    (expected) => {
      const collector = file.collectors.find((c) => c.id === expected.id);
      expect(collector).toBeDefined();
      expect(collector?.displayNameEn).toBe(expected.displayNameEn);
      expect(collector?.displayNameZh).toBe(expected.displayNameZh);
      expect(collector?.officialVenueUrl).toBe(expected.officialVenueUrl);
      expect(collector?.allowedOfficialHosts).toEqual(
        expected.allowedOfficialHosts
      );
      expect(collector?.freshnessMode).toBe("demo_snapshot");
      expect(collector?.dataOrigin.toLowerCase()).not.toContain(
        "national theatre"
      );
    }
  );

  it("nact-tokyo is National Art Center not National Theatre", () => {
    const nact = file.collectors.find(
      (c) => c.id === NX_PLAYGROUND_EVENT_SOURCE_ACCEPTANCE_ID
    );
    expect(nact?.displayNameEn).toBe("The National Art Center, Tokyo");
    expect(nact?.displayNameZh).toBe("國立新美術館");
    expect(nact?.displayNameEn).not.toMatch(/Theatre/i);
    expect(nact?.dataOrigin).not.toMatch(/tfam-official pattern/i);
  });
});

describe("nx-playground officialUrl allowlist", () => {
  const nactHosts = ["www.nact.jp", "nact.jp"];
  const venue = "https://www.nact.jp/";

  it("accepts allowlisted exhibition URLs", () => {
    const result = resolveNxPlaygroundOfficialUrl(
      "https://www.nact.jp/exhibition_special/2026/shojomanga/",
      nactHosts,
      venue
    );
    expect(result.kind).toBe("exhibition");
    expect(result.href).toBe(
      "https://www.nact.jp/exhibition_special/2026/shojomanga/"
    );
  });

  it("rejects unallowlisted hosts and non-https schemes", () => {
    expect(
      resolveNxPlaygroundOfficialUrl(
        "https://evil.example/phish",
        nactHosts,
        venue
      )
    ).toEqual({ href: venue, kind: "venue" });
    expect(
      resolveNxPlaygroundOfficialUrl("javascript:alert(1)", nactHosts, venue)
    ).toEqual({ href: venue, kind: "venue" });
    expect(
      resolveNxPlaygroundOfficialUrl("http://www.nact.jp/foo", nactHosts, venue)
    ).toEqual({ href: venue, kind: "venue" });
  });
});

describe("nx-playground eventId portal path", () => {
  it("sanitizes eventId and builds locale-prefixed return path", () => {
    expect(sanitizeNxPlaygroundEventId("event_ext_nact_shojo_manga")).toBe(
      "event_ext_nact_shojo_manga"
    );
    expect(sanitizeNxPlaygroundEventId("bad id!")).toBeUndefined();
    expect(
      buildNxPlaygroundEventPortalPath(
        "event_ext_nact_shojo_manga",
        "zh-TW",
        "/zh-TW/events?collector=nact-tokyo"
      )
    ).toBe("/zh-TW/events/event_ext_nact_shojo_manga");
  });

  it("resolveNxPlaygroundEventCollector uses eventId for event portal URL", () => {
    const result = resolveNxPlaygroundEventCollector("nact-tokyo", {
      eventId: "event_ext_nact_shojo_manga",
      eventLocale: "zh-TW",
      officialUrl: "https://www.nact.jp/exhibition_special/2026/shojomanga/",
    });
    expect(result.status).toBe("resolved");
    if (result.status === "resolved") {
      expect(result.eventPortalUrl).toMatch(
        /\/zh-TW\/events\/event_ext_nact_shojo_manga/
      );
      expect(result.officialLink.kind).toBe("exhibition");
      expect(result.officialLink.href).toContain("shojomanga");
    }
  });
});
