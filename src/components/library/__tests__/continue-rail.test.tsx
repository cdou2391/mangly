import { StyleSheet } from "react-native";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import type { ContinueCard } from "@/utils/continueReading";
import { ContinueRail } from "../ContinueRail";

const card = (id: number, over: Partial<ContinueCard> = {}): ContinueCard => ({ trackingId: id, title: `Reading ${id}`, coverUrl: null, read: 23, next: 24, toGo: 22, url: "https://x.test/m/chapter-23/", hasSource: false, ...over });
const rail = (cards: ContinueCard[], over: Partial<React.ComponentProps<typeof ContinueRail>> = {}) => render(<ContinueRail cards={cards} resumingId={null} onResume={jest.fn()} {...over} />);

it("shows nothing when there is nothing to continue", async () => {
  const { toJSON } = await rail([]);
  expect(toJSON()).toBeNull();
});

it("has a heading, and a card for each title with the next chapter and how many are left", async () => {
  await rail([card(1), card(2, { read: 3, next: 4, toGo: 1 })]);
  expect(screen.getByText("CONTINUE READING")).toBeTruthy();
  expect(screen.getByText("Reading 1")).toBeTruthy();
  expect(screen.getAllByText("Next up: Ch. 24")).toHaveLength(1);
  expect(screen.getByText("On Ch. 23 · 22 to go")).toBeTruthy();
  expect(screen.getByText("Next up: Ch. 4")).toBeTruthy();
  expect(screen.getByText("On Ch. 3 · 1 to go")).toBeTruthy();
});

it("keeps the card's text short enough not to be cut off beside the play button", async () => {
  await rail([card(1, { read: 1163.5, toGo: 1000, next: 1164 })]); // the longest realistic numbers
  const lines = screen.getAllByText(/^(Next up|On Ch\.)/).map((n) => String(n.props.children));
  expect(lines.every((l) => l.length <= 26)).toBe(true);
});

it("reports the card that is tapped", async () => {
  const onResume = jest.fn();
  await rail([card(1), card(2)], { onResume });
  await fireEvent.press(screen.getByRole("button", { name: "Continue Reading 2" }));
  expect(onResume).toHaveBeenCalledTimes(1);
  expect(onResume).toHaveBeenCalledWith(expect.objectContaining({ trackingId: 2 }));
});

it("tells a screen reader what a tap will open", async () => {
  await rail([card(1, { hasSource: true }), card(2, { hasSource: false, url: "https://x.test/c/" }), card(3, { hasSource: false, url: null })]);
  expect(screen.getByRole("button", { name: "Continue Reading 1" }).props.accessibilityHint).toBe("Opens the next chapter");
  expect(screen.getByRole("button", { name: "Continue Reading 2" }).props.accessibilityHint).toBe("Opens the last chapter you read");
  expect(screen.getByRole("button", { name: "Continue Reading 3" }).props.accessibilityHint).toBe("Opens the title");
});

it("shows which title is being looked up, and holds the others meanwhile", async () => {
  await rail([card(1, { hasSource: true }), card(2, { hasSource: true })], { resumingId: 1 });
  const busy = screen.getByRole("button", { name: "Continue Reading 1" });
  expect(busy.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
  expect(within(busy).queryByTestId("play-icon")).toBeNull(); // a spinner instead
  expect(screen.getByRole("button", { name: "Continue Reading 2" }).props.accessibilityState).toMatchObject({ busy: false, disabled: true });
});

it("is not held while nothing is being looked up", async () => {
  await rail([card(1)]);
  expect(screen.getByRole("button", { name: "Continue Reading 1" }).props.accessibilityState).toMatchObject({ busy: false, disabled: false });
});

it("shows how far through the title you are, as chapters read out of read plus left", async () => {
  await rail([card(1, { read: 10, toGo: 30 }), card(2, { read: 3, toGo: 1 }), card(3, { read: 10.5, toGo: 5 })]);
  const width = (id: number) => StyleSheet.flatten(screen.getByTestId(`continue-progress-${id}`).props.style).width;
  expect(width(1)).toBe("25%"); // 10 of 40
  expect(width(2)).toBe("75%"); // 3 of 4
  expect(width(3)).toBe("70%"); // 10.5 of 15 (a half chapter counts as the chapter before it in the total)
});

it("shows a play mark on each card, and a spinner in its place while looking", async () => {
  const { rerender } = await rail([card(1)]);
  expect(screen.getByTestId("play-icon")).toBeTruthy();
  await rerender(<ContinueRail cards={[card(1)]} resumingId={1} onResume={jest.fn()} />);
  expect(screen.queryByTestId("play-icon")).toBeNull();
});
