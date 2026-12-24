import { renderHook, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { trackingApi } from "@/api/endpoints";
import type { ChapterList } from "@/api/types";
import { CHAPTERS_STALE_MS, chaptersQuery, chaptersWithin, useChapterList } from "../useChapterList";

jest.mock("@/api/endpoints", () => ({ trackingApi: { chapters: jest.fn() } }));
const chapters = trackingApi.chapters as jest.Mock;

const LIST: ChapterList = { source: "mangaread", fetched_at: "2026-10-29T00:00:00Z", chapters: [{ name: "Chapter 2", url: "https://x.test/2", number: 2 }] };
const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

beforeEach(() => jest.clearAllMocks());

describe("useChapterList", () => {
  const wrap = (client: QueryClient) => ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

  it("asks for this title's chapters and keeps them for a while", async () => {
    chapters.mockResolvedValue(LIST);
    const client = newClient();
    const { result } = await renderHook(() => useChapterList(7, true), { wrapper: wrap(client) });
    await waitFor(() => expect(result.current.data).toEqual(LIST));
    expect(chapters).toHaveBeenCalledWith(7);
    expect(chaptersQuery(7).staleTime).toBe(CHAPTERS_STALE_MS);
    expect(chaptersQuery(7).queryKey).toEqual(["chapters", 7]);
  });

  it("asks for nothing when it is not enabled", async () => {
    await renderHook(() => useChapterList(7, false), { wrapper: wrap(newClient()) });
    expect(chapters).not.toHaveBeenCalled();
  });

  it("does not retry a failure: the list is an extra, and the page carries on without it", async () => {
    chapters.mockRejectedValue(new Error("Scraper unavailable"));
    const { result } = await renderHook(() => useChapterList(7, true), { wrapper: wrap(newClient()) });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(chapters).toHaveBeenCalledTimes(1);
  });

  it("keeps each title's list apart", async () => {
    chapters.mockResolvedValue(LIST);
    const client = newClient();
    await renderHook(() => useChapterList(7, true), { wrapper: wrap(client) });
    await renderHook(() => useChapterList(8, true), { wrapper: wrap(client) });
    await waitFor(() => expect(chapters).toHaveBeenCalledTimes(2));
    expect(chapters.mock.calls.map((c) => c[0]).sort()).toEqual([7, 8]);
  });
});

describe("chaptersWithin", () => {
  it("gives the list as soon as it arrives", async () => {
    chapters.mockResolvedValue(LIST);
    expect(await chaptersWithin(newClient(), 7, 5000)).toEqual(LIST);
  });

  it("gives the list from the cache without asking again", async () => {
    chapters.mockResolvedValue(LIST);
    const client = newClient();
    client.setQueryData(chaptersQuery(7).queryKey, LIST);
    expect(await chaptersWithin(client, 7, 5000)).toEqual(LIST);
    expect(chapters).not.toHaveBeenCalled();
  });

  it("is null when the list cannot be had", async () => {
    chapters.mockRejectedValue(new Error("Scraper unavailable"));
    expect(await chaptersWithin(newClient(), 7, 5000)).toBeNull();
  });

  it("is null when it does not come in time, and the answer is still kept when it does arrive", async () => {
    let arrive!: () => void;
    chapters.mockReturnValue(new Promise((resolve) => (arrive = () => resolve(LIST))));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); // a kept cache, as in the app
    try {
      expect(await chaptersWithin(client, 7, 30)).toBeNull();
      arrive();
      await waitFor(() => expect(client.getQueryData(chaptersQuery(7).queryKey)).toEqual(LIST));
      expect(await chaptersWithin(client, 7, 30)).toEqual(LIST); // the next tap is instant
      expect(chapters).toHaveBeenCalledTimes(1);
    } finally {
      client.clear(); // the cache's own clean-up timers would keep the test run from ending
    }
  });

  it("stops waiting once answered: no timer is left running", async () => {
    jest.useFakeTimers();
    try {
      chapters.mockResolvedValue(LIST);
      const answer = chaptersWithin(newClient(), 7, 5000);
      await jest.advanceTimersByTimeAsync(0);
      expect(await answer).toEqual(LIST);
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });
});
