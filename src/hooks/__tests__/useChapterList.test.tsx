import { renderHook, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { trackingApi } from "@/api/endpoints";
import type { ChapterList } from "@/api/types";
import { CHAPTERS_STALE_MS, chaptersQuery, useChapterList } from "../useChapterList";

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
