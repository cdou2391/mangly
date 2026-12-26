import { StyleSheet } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { TrackedManga } from "@/api/types";
import { LibraryRow } from "../LibraryRow";

const NOW = "2026-10-14T12:00:00Z";
const item = {
  id: 1, user_id: 1, manga_id: 1, preferred_source_record_id: null, last_chapter_read: "5", last_chapter_url: null, reading_status: "reading", user_status_override: null,
  notifications_enabled: true, rating: null, created_at: NOW, updated_at: NOW, preferred_source_record: null,
  manga: { id: 1, canonical_name: "Berserk", genres: null, author: null, summary: null, cover_url: null, latest_chapter: "9", latest_chapter_url: null, global_status: "ongoing", created_at: NOW, updated_at: NOW },
} as TrackedManga;

beforeEach(() => {
  jest.useFakeTimers();
  const helper = require("react-native/src/private/animated/NativeAnimatedHelper").default;
  jest.spyOn(helper, "shouldUseNativeDriver").mockReturnValue(false);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it("opens the title when tapped, and sinks a little under the finger", async () => {
  const onPress = jest.fn();
  await render(<LibraryRow item={item} onPress={onPress} />);
  const row = screen.getByRole("button", { name: /^Berserk\./ });
  const scale = () => StyleSheet.flatten(row.parent!.props.style).transform[0].scale as number;
  expect(scale()).toBe(1);
  await fireEvent(row, "pressIn");
  for (let i = 0; i < 6; i++) await act(async () => void jest.advanceTimersByTime(20));
  expect(scale()).toBeLessThan(1);
  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalledTimes(1);
});

describe("when it was last read", () => {
  it("shows it between where you are and the latest chapter, and speaks it", async () => {
    await render(<LibraryRow item={item} readWhen="5h ago" onPress={jest.fn()} />);
    expect(screen.getByText("Ch. 5  ·  last read 5h ago  ·  Latest Ch. 9")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Berserk\. Read Ch\. 5\. Last read 5h ago\. Latest Ch\. 9\./ })).toBeTruthy();
  });

  it("says yesterday in lower case, and leaves a title you have not started as it was", async () => {
    const { rerender } = await render(<LibraryRow item={item} readWhen="Yesterday" onPress={jest.fn()} />);
    expect(screen.getByText(/last read yesterday/)).toBeTruthy();
    await rerender(<LibraryRow item={{ ...item, last_chapter_read: null }} readWhen="Mon" onPress={jest.fn()} />);
    expect(screen.getByText("Not started  ·  Latest Ch. 9")).toBeTruthy();
  });

  it("shows nothing extra when no date is given", async () => {
    await render(<LibraryRow item={item} onPress={jest.fn()} />);
    expect(screen.getByText("Read Ch. 5  ·  Latest Ch. 9")).toBeTruthy();
  });
});
