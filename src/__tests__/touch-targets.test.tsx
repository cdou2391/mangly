import { render, screen } from "@testing-library/react-native";
import { FilterChips } from "@/components/library/FilterChips";
import { ResultCard } from "@/components/search/ResultCard";
import { SourceFilter } from "@/components/search/SourceFilter";
import { FeedFilter } from "@/components/updates/FeedFilter";
import { MIN_TOUCH, slopFor } from "@/utils/touch";
import type { TitleGroup } from "@/utils/search";

type Slop = { top?: number; bottom?: number; left?: number; right?: number } | undefined;
const tall = (height: number, slop: Slop) => height + (slop?.top ?? 0) + (slop?.bottom ?? 0);

describe("slopFor", () => {
  it("grows a short control up to the minimum, evenly, and leaves a tall one alone", () => {
    expect(slopFor(34)).toEqual({ top: 5, bottom: 5, left: 0, right: 0 });
    expect(slopFor(32)).toEqual({ top: 6, bottom: 6, left: 0, right: 0 });
    expect(slopFor(43)).toEqual({ top: 1, bottom: 1, left: 0, right: 0 }); // never short of the minimum, even by a point
    expect(slopFor(44)).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(slopFor(52)).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });

  it("grows sideways only when asked for a width, so a chip never reaches into the next one", () => {
    expect(slopFor(42, 42)).toEqual({ top: 1, bottom: 1, left: 1, right: 1 });
    expect(slopFor(38)).toMatchObject({ left: 0, right: 0 });
  });

  it("always reaches the minimum", () => {
    for (let h = 20; h <= 60; h++) expect(tall(h, slopFor(h))).toBeGreaterThanOrEqual(MIN_TOUCH);
  });
});

describe("small controls can still be tapped easily", () => {
  it("library filter chips", async () => {
    await render(<FilterChips value="all" counts={{ all: 3, reading: 2, plan_to_read: 1, on_hold: 0, completed: 0, dropped: 0 }} onChange={jest.fn()} unreadOnly={false} unreadCount={2} onToggleUnread={jest.fn()} />);
    for (const name of [/^All, 3/, /^Reading, 2/, /^Unread only, 2/]) expect(tall(34, screen.getByRole("button", { name }).props.hitSlop)).toBeGreaterThanOrEqual(MIN_TOUCH);
  });

  it("the All / New switch in Updates", async () => {
    await render(<FeedFilter value="all" counts={{ all: 4, new: 1 }} onChange={jest.fn()} />);
    for (const button of screen.getAllByRole("button")) expect(tall(34, button.props.hitSlop)).toBeGreaterThanOrEqual(MIN_TOUCH);
  });

  it("the site filter in Search", async () => {
    await render(<SourceFilter sources={["mangaread", "weebcentral"]} value={null} onChange={jest.fn()} />);
    for (const button of screen.getAllByRole("button")) expect(tall(32, button.props.hitSlop)).toBeGreaterThanOrEqual(MIN_TOUCH);
  });

  it("the Track button on a search result", async () => {
    const group = { key: "k", title: "Berserk", cover_url: null, author: null, status: null, candidates: [{ source: "mangaread", title: "Berserk", url: "u", cover_url: null, author: null, status: null, alternative_titles: [] }] } as unknown as TitleGroup;
    await render(<ResultCard group={group} inLibrary={false} state={undefined} onTrack={jest.fn()} onOpen={jest.fn()} onPreview={jest.fn()} />);
    expect(tall(38, screen.getByRole("button", { name: "Track Berserk" }).props.hitSlop)).toBeGreaterThanOrEqual(MIN_TOUCH);
  });
});
