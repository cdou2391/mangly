import type { ChapterEntry } from "@/api/types";
import { isWebLink } from "./browser";

const SAME = 1e-9;

/** The entries that can be opened: a numbered or unnumbered chapter whose link is a web address. */
const openable = (chapters: ChapterEntry[]) => chapters.filter((c) => isWebLink(c.url));

/**
 * Of several entries with one number (a re-upload, a special), the one named for it most plainly ("Chapter 10", not
 * "Chapter 10 - Extra"), else the first the site lists.
 */
function pick(entries: ChapterEntry[], n: number): ChapterEntry | null {
  if (entries.length <= 1) return entries[0] ?? null;
  const plain = new RegExp(`^(?:chapter|ch\\.?|episode|ep\\.?)\\s*${String(n).replace(".", "\\.")}$`, "i");
  return entries.find((c) => plain.test(c.name.trim())) ?? entries[0];
}

/** The chapter with exactly this number, or null when the site does not list it. */
export function chapterAt(chapters: ChapterEntry[], n: number): ChapterEntry | null {
  return pick(
    openable(chapters).filter((c) => c.number !== null && Math.abs(c.number - n) < SAME),
    n,
  );
}

/** The chapter after this number: the lowest-numbered one above it (chapters are not always one apart), or null. */
export function chapterAfter(chapters: ChapterEntry[], n: number): ChapterEntry | null {
  let next: number | null = null;
  const above = openable(chapters).filter((c): c is ChapterEntry & { number: number } => c.number !== null && c.number > n + SAME);
  for (const c of above) if (next === null || c.number < next) next = c.number;
  return next === null ? null : chapterAt(above, next);
}

/** The first chapter of the title: the lowest-numbered one, or null when none has a number. */
export function firstChapter(chapters: ChapterEntry[]): ChapterEntry | null {
  const numbered = openable(chapters).filter((c): c is ChapterEntry & { number: number } => c.number !== null);
  if (numbered.length === 0) return null;
  const lowest = Math.min(...numbered.map((c) => c.number));
  return chapterAt(numbered, lowest);
}
