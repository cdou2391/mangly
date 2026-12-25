import { useQuery } from "@tanstack/react-query";
import { trackingApi } from "@/api/endpoints";

/** How long a title's chapters are trusted on the phone; the server keeps its own copy for hours and drops it when a chapter comes out. */
export const CHAPTERS_STALE_MS = 30 * 60_000;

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
