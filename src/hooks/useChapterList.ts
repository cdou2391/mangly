import { QueryObserver, useQuery, type QueryClient } from "@tanstack/react-query";
import type { ChapterList } from "@/api/types";
import { trackingApi } from "@/api/endpoints";

/** How long a title's chapters are trusted on the phone; the server keeps its own copy for hours and drops it when a chapter comes out. */
export const CHAPTERS_STALE_MS = 30 * 60_000;

/** How long a tap on Continue (in the Library) waits for the title's chapter list before opening the last chapter's page instead. */
export const RESUME_WAIT_MS = 8000;

export const chaptersQuery = (trackingId: number) => ({
  queryKey: ["chapters", trackingId] as const,
  queryFn: () => trackingApi.chapters(trackingId),
  staleTime: CHAPTERS_STALE_MS,
  retry: false,
});

/**
 * Every chapter of a title with its link, which lets the app open a particular chapter (yours, the next one) instead of only the
 * newest. It is an extra, so a failure is not retried or shown: the page carries on with the links it already has. Not kept for
 * offline use (it can be a thousand rows, and opening a chapter needs a connection anyway).
 */
export function useChapterList(trackingId: number, enabled: boolean) {
  return useQuery({ ...chaptersQuery(trackingId), enabled });
}

/**
 * Asks for a title's chapters now and waits at most `ms`; null when they did not come (or could not be had). Held by an observer
 * while it waits, so the request is not dropped half-way, and left running when the wait ends: its answer still lands in the cache
 * for the next time. Answers from the cache straight away when it already has the list.
 */
export function chaptersWithin(client: QueryClient, trackingId: number, ms: number): Promise<ChapterList | null> {
  return new Promise((resolve) => {
    const observer = new QueryObserver(client, chaptersQuery(trackingId));
    let finished = false;
    let unsubscribe = () => {};
    const timer = setTimeout(() => finish(null), ms);
    function finish(list: ChapterList | null) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      unsubscribe();
      resolve(list);
    }
    unsubscribe = observer.subscribe((result) => {
      if (result.isSuccess) finish(result.data);
      else if (result.isError) finish(null);
    });
    const now = observer.getCurrentResult();
    if (now.isSuccess) finish(now.data);
    else if (now.isError) finish(null);
  });
}
