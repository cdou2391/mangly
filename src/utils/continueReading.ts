import type { TrackedManga } from "@/api/types";
import { parseChapter, urlChapter } from "./chapters";

/**
 * The chapter link saved with a title's progress, unless it is plainly for another chapter than the one the reader says they
 * are on (a link left over from an earlier edit of the progress). Null when there is none to trust.
 */
export function savedChapterUrl(item: TrackedManga): string | null {
  const url = item.last_chapter_url;
  if (!url) return null;
  const linked = urlChapter(url);
  const read = parseChapter(item.last_chapter_read);
  return linked === null || read === null || linked === read ? url : null;
}
