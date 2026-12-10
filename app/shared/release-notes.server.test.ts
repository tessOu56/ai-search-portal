import { describe, expect, it } from "vitest";

import {
  getReleaseNoteByVersion,
  getReleaseNotes,
} from "./release-notes.server";

describe("release notes locale", () => {
  it("returns English summary and highlights for en", () => {
    const notes = getReleaseNotes("en");
    expect(notes[0]?.summary).toMatch(/First stable release/i);
    expect(notes[0]?.highlights[0]).toMatch(/AI search/i);
    expect(notes[0]?.summary).not.toMatch(/首次正式版/);
  });

  it("returns Traditional Chinese for zh-TW", () => {
    const note = getReleaseNoteByVersion("1.0.0", "zh-TW");
    expect(note?.summary).toMatch(/首次正式版/);
    expect(note?.highlights[0]).toMatch(/AI 搜尋/);
  });
});
