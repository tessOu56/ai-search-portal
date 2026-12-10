import releaseNotesData from "../../content/release-notes.json";
import appPackage from "../../package.json";

export type ReleaseNote = {
  version: string;
  date: string;
  summary: string;
  highlights: string[];
  commits: string[];
};

type LocalizedText = string | { en?: string; "zh-TW"?: string };
type LocalizedList = string[] | { en?: string[]; "zh-TW"?: string[] };

type RawReleaseNote = {
  version: string;
  date: string;
  summary: LocalizedText;
  highlights: LocalizedList;
  commits: string[];
};

function pickLocalizedText(value: LocalizedText, locale: string): string {
  if (typeof value === "string") return value;
  const isEn = locale.toLowerCase().startsWith("en");
  if (isEn) return value.en ?? value["zh-TW"] ?? "";
  return value["zh-TW"] ?? value.en ?? "";
}

function pickLocalizedList(value: LocalizedList, locale: string): string[] {
  if (Array.isArray(value)) return value;
  const isEn = locale.toLowerCase().startsWith("en");
  if (isEn) return value.en ?? value["zh-TW"] ?? [];
  return value["zh-TW"] ?? value.en ?? [];
}

function parseReleaseNotes(data: unknown): RawReleaseNote[] {
  if (!Array.isArray(data)) return [];
  return data.filter((item: unknown): item is RawReleaseNote => {
    if (typeof item !== "object" || item === null) return false;
    const note = item as RawReleaseNote;
    return (
      typeof note.version === "string" &&
      typeof note.date === "string" &&
      (typeof note.summary === "string" ||
        (typeof note.summary === "object" && note.summary !== null)) &&
      (Array.isArray(note.highlights) ||
        (typeof note.highlights === "object" && note.highlights !== null)) &&
      Array.isArray(note.commits)
    );
  });
}

let cached: RawReleaseNote[] | null = null;

function getRawReleaseNotes(): RawReleaseNote[] {
  if (cached === null) {
    cached = parseReleaseNotes(releaseNotesData);
  }
  return cached;
}

export function getReleaseNotes(locale = "zh-TW"): ReleaseNote[] {
  return getRawReleaseNotes().map((note) => ({
    version: note.version,
    date: note.date,
    summary: pickLocalizedText(note.summary, locale),
    highlights: pickLocalizedList(note.highlights, locale),
    commits: [...note.commits],
  }));
}

export function getReleaseNoteByVersion(
  version: string,
  locale = "zh-TW"
): ReleaseNote | null {
  const list = getReleaseNotes(locale);
  const normalized = version.replace(/^v/, "");
  return list.find((r) => r.version === normalized) ?? null;
}

export function getCurrentVersion(): string {
  const version = appPackage.version;
  return typeof version === "string" ? version : "0.0.0";
}
