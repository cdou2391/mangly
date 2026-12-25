import type { TrackedManga } from "@/api/types";
import { savedChapterUrl } from "../continueReading";

const item = (id: number, over: Partial<TrackedManga> = {}, latest: string | null = "45"): TrackedManga =>
  ({
    id, user_id: 1, manga_id: id, preferred_source_record_id: null, last_chapter_read: "23", last_chapter_url: null, reading_status: "reading", user_status_override: null,
    notifications_enabled: true, rating: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-10-01T00:00:00Z", preferred_source_record: null,
    manga: { id, canonical_name: `Title ${id}`, genres: null, author: null, summary: null, cover_url: "c.jpg", latest_chapter: latest, latest_chapter_url: null, global_status: "ongoing", created_at: "", updated_at: "" },
    ...over,
  }) as TrackedManga;

describe("savedChapterUrl", () => {
  it("keeps the saved link when it names the chapter being read, or does not name one", () => {
    expect(savedChapterUrl(item(1, { last_chapter_url: "https://x.test/m/chapter-23/" }))).toBe("https://x.test/m/chapter-23/");
    expect(savedChapterUrl(item(1, { last_chapter_url: "https://weeb.test/chapters/01HQ8Z" }))).toBe("https://weeb.test/chapters/01HQ8Z");
    expect(savedChapterUrl(item(1, { last_chapter_read: null, last_chapter_url: "https://x.test/m/chapter-23/" }))).toBe("https://x.test/m/chapter-23/");
  });
  it("drops a link that is plainly for another chapter, and a missing one", () => {
    expect(savedChapterUrl(item(1, { last_chapter_url: "https://x.test/m/chapter-40/" }))).toBeNull();
    expect(savedChapterUrl(item(1))).toBeNull();
  });
});
