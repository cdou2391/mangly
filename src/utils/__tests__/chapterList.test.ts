import type { ChapterEntry } from "@/api/types";
import { chapterAfter, chapterAt, firstChapter } from "../chapterList";

const ch = (number: number | null, name = number === null ? "Extra" : `Chapter ${number}`, url = `https://x.test/${name.replace(/\W+/g, "-")}`): ChapterEntry => ({ name, url, number });
const LIST = [ch(12), ch(11), ch(10.5), ch(10), ch(9), ch(null), ch(1)]; // newest first, as the site lists them

describe("chapterAt", () => {
  it("finds the chapter with exactly this number", () => {
    expect(chapterAt(LIST, 10)?.name).toBe("Chapter 10");
    expect(chapterAt(LIST, 10.5)?.name).toBe("Chapter 10.5");
  });
  it("finds nothing for a chapter the site does not list", () => {
    expect(chapterAt(LIST, 5)).toBeNull();
    expect(chapterAt([], 1)).toBeNull();
  });
  it("is not fooled by float noise", () => {
    expect(chapterAt([ch(0.1 + 0.2)], 0.3)?.name).toContain("Chapter");
  });
  it("prefers the plainly named one of several with the same number", () => {
    const list = [ch(10, "Chapter 10 - Extra", "https://x.test/extra"), ch(10, "Chapter 10", "https://x.test/plain")];
    expect(chapterAt(list, 10)?.url).toBe("https://x.test/plain");
    expect(chapterAt([ch(10, "Ch. 10", "https://x.test/a"), ch(10, "Special", "https://x.test/b")], 10)?.url).toBe("https://x.test/a");
  });
  it("takes the first listed when none is plainly named", () => {
    const list = [ch(10, "Chapter 10 - A", "https://x.test/a"), ch(10, "Chapter 10 - B", "https://x.test/b")];
    expect(chapterAt(list, 10)?.url).toBe("https://x.test/a");
  });
  it("matches a half chapter's plain name without treating the dot as any character", () => {
    const list = [ch(10.5, "Chapter 10x5", "https://x.test/other"), ch(10.5, "Chapter 10.5", "https://x.test/half")];
    expect(chapterAt(list, 10.5)?.url).toBe("https://x.test/half"); // an unescaped dot would take "10x5" as plain too, and it is listed first
  });
  it("never offers a link that is not a web address", () => {
    expect(chapterAt([ch(1, "Chapter 1", "javascript:alert(1)")], 1)).toBeNull();
    expect(chapterAt([ch(1, "Chapter 1", "intent://x#Intent;end")], 1)).toBeNull();
  });
});

describe("chapterAfter", () => {
  it("is the lowest-numbered chapter above this one, not just one more", () => {
    expect(chapterAfter(LIST, 9)?.name).toBe("Chapter 10");
    expect(chapterAfter(LIST, 10)?.name).toBe("Chapter 10.5");
    expect(chapterAfter(LIST, 10.5)?.name).toBe("Chapter 11");
    expect(chapterAfter([ch(20), ch(5)], 5)?.name).toBe("Chapter 20"); // a gap in the numbering
  });
  it("is null at the newest chapter, and when nothing is numbered", () => {
    expect(chapterAfter(LIST, 12)).toBeNull();
    expect(chapterAfter(LIST, 99)).toBeNull();
    expect(chapterAfter([ch(null)], 0)).toBeNull();
  });
  it("starts from before chapter 1 for a reader on chapter 0", () => {
    expect(chapterAfter(LIST, 0)?.name).toBe("Chapter 1");
  });
  it("skips unnumbered entries and links that cannot be opened", () => {
    expect(chapterAfter([ch(3, "Chapter 3", "javascript:x"), ch(4), ch(null)], 2)?.name).toBe("Chapter 4");
  });
});

describe("firstChapter", () => {
  it("is the lowest-numbered chapter", () => {
    expect(firstChapter(LIST)?.name).toBe("Chapter 1");
  });
  it("is null when nothing is numbered or openable", () => {
    expect(firstChapter([ch(null)])).toBeNull();
    expect(firstChapter([])).toBeNull();
    expect(firstChapter([ch(1, "Chapter 1", "file:///x")])).toBeNull();
  });
});
