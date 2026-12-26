import { StyleSheet, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ProgressCard } from "../ProgressCard";
import { ReadActions } from "../ReadActions";
import { TAGS_SHOWN, TagList } from "../TagList";

describe("TagList", () => {
  const many = Array.from({ length: TAGS_SHOWN + 3 }, (_, i) => `Tag${i + 1}`);

  it("shows every tag when there are few, with nothing to expand", async () => {
    await render(<TagList tags={["Action", "Drama"]} />);
    expect(screen.getByText("Action")).toBeTruthy();
    expect(screen.getByText("Drama")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("folds the tags past the first few behind +N, and opens them all", async () => {
    await render(<TagList tags={many} />);
    expect(screen.getByText("Tag1")).toBeTruthy();
    expect(screen.getByText(`Tag${TAGS_SHOWN}`)).toBeTruthy();
    expect(screen.queryByText(`Tag${TAGS_SHOWN + 1}`)).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Show 3 more tags" }));
    expect(screen.getByText(`Tag${TAGS_SHOWN + 3}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Show fewer tags" }));
    expect(screen.queryByText(`Tag${TAGS_SHOWN + 1}`)).toBeNull();
  });

  it("says 'tag', not 'tags', for one", async () => {
    await render(<TagList tags={Array.from({ length: TAGS_SHOWN + 1 }, (_, i) => `T${i}`)} />);
    expect(screen.getByRole("button", { name: "Show 1 more tag" })).toBeTruthy();
  });

  it("draws the tags tinted and borderless, unlike the outlined controls around them", async () => {
    await render(<TagList tags={["Action"]} />);
    const chip = StyleSheet.flatten(screen.getByLabelText("Action").props.style);
    expect(chip.borderWidth).toBeUndefined();
    expect(chip.backgroundColor).toBeTruthy();
  });
});

describe("ProgressCard", () => {
  const card = (over: Partial<React.ComponentProps<typeof ProgressCard>> = {}) =>
    render(
      <ProgressCard read="Ch. 10" latest="Ch. 223" progress={0.04} behindBy={213} markLabel="Mark Ch. 223 as read" markBusy={false} onMark={jest.fn()} {...over}>
        <Text>editor</Text>
      </ProgressCard>,
    );

  it("says where the reader is, of how many, and how far behind", async () => {
    await card();
    expect(screen.getByText("Ch. 10")).toBeTruthy();
    expect(screen.getByText("of Ch. 223")).toBeTruthy();
    expect(screen.getByText("213 behind")).toBeTruthy();
    expect(screen.getByLabelText("You are on Ch. 10, of Ch. 223, 213 chapters behind")).toBeTruthy();
    expect(screen.getByText("editor")).toBeTruthy();
  });

  it("says one chapter, not one chapters, and caps a huge number", async () => {
    const { rerender } = await card({ behindBy: 1 });
    expect(screen.getByLabelText("You are on Ch. 10, of Ch. 223, 1 chapter behind")).toBeTruthy();
    await rerender(
      <ProgressCard read="Ch. 1" latest="Ch. 5000" progress={0} behindBy={4999} markLabel={null} markBusy={false} onMark={jest.fn()}>
        <Text>editor</Text>
      </ProgressCard>,
    );
    expect(screen.getByText("999+ behind")).toBeTruthy();
  });

  it("says caught up, not 0 behind, at the latest chapter", async () => {
    await card({ behindBy: 0, markLabel: null, progress: 1 });
    expect(screen.getByText("Caught up")).toBeTruthy();
    expect(screen.queryByText(/behind/)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not call a title caught up before it is started, even with nothing to read", async () => {
    await card({ read: null, behindBy: 0, progress: null, markLabel: null });
    expect(screen.queryByText("Caught up")).toBeNull();
  });

  it("says Not started, with no badge, before the first chapter", async () => {
    await card({ read: null, behindBy: null, progress: null, markLabel: null });
    expect(screen.getByText("Not started")).toBeTruthy();
    expect(screen.queryByText("Caught up")).toBeNull();
  });

  it("does not call a title you have not started behind: it says how many chapters there are to read, without the warning badge", async () => {
    await card({ read: null, latest: "Ch. 101", behindBy: 101, progress: 0, markLabel: "Mark Ch. 101 as read" });
    expect(screen.getByText("Not started")).toBeTruthy();
    expect(screen.getByText("101 to read")).toBeTruthy();
    expect(screen.queryByText(/behind/)).toBeNull();
    expect(screen.getByLabelText("Not started, of Ch. 101, 101 chapters to read")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mark Ch. 101 as read" })).toBeTruthy(); // the shortcut stays
  });

  it("says one chapter to read, and caps a huge number", async () => {
    const { rerender } = await card({ read: null, latest: "Ch. 1", behindBy: 1, progress: 0, markLabel: null });
    expect(screen.getByLabelText("Not started, of Ch. 1, 1 chapter to read")).toBeTruthy();
    await rerender(
      <ProgressCard read={null} latest="Ch. 5000" progress={0} behindBy={5000} markLabel={null} markBusy={false} onMark={jest.fn()}>
        <Text>editor</Text>
      </ProgressCard>,
    );
    expect(screen.getByText("999+ to read")).toBeTruthy();
  });

  it("has a quiet shortcut to mark everything read, that does nothing while busy", async () => {
    const onMark = jest.fn();
    const { rerender } = await card({ onMark });
    await fireEvent.press(screen.getByRole("button", { name: "Mark Ch. 223 as read" }));
    expect(onMark).toHaveBeenCalledTimes(1);
    await rerender(
      <ProgressCard read="Ch. 10" latest="Ch. 223" progress={0.04} behindBy={213} markLabel="Mark Ch. 223 as read" markBusy onMark={onMark}>
        <Text>editor</Text>
      </ProgressCard>,
    );
    expect(screen.getByRole("button", { name: "Mark Ch. 223 as read" }).props.accessibilityState?.disabled).toBeTruthy();
  });
});

describe("ReadActions, for a title you have not started", () => {
  const show = (props: Partial<React.ComponentProps<typeof ReadActions>>) =>
    render(<ReadActions primary={null} others={[]} currentLabel={null} nextLabel={null} siteName="MangaRead" onOpen={jest.fn()} {...props} />);

  it("says why it opens the latest chapter when there is no way to the first one", async () => {
    await show({ primary: { kind: "latest", url: "https://x.test/101" }, latestLabel: "Ch. 101" });
    expect(screen.getByRole("button", { name: "Read latest chapter (Ch. 101)" })).toBeTruthy();
    expect(screen.getByText("The first chapter isn't available yet")).toBeTruthy();
  });

  it("does not say that without the latest chapter's number, or to someone who is reading", async () => {
    const { rerender } = await show({ primary: { kind: "latest", url: "https://x.test/101" } });
    expect(screen.getByRole("button", { name: "Read latest chapter" })).toBeTruthy();
    await rerender(<ReadActions primary={{ kind: "latest", url: "https://x.test/101" }} others={[]} currentLabel="Ch. 10" nextLabel={null} latestLabel="Ch. 101" siteName={null} onOpen={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Read latest chapter" })).toBeTruthy();
    expect(screen.queryByText("The first chapter isn't available yet")).toBeNull();
  });

  it("says the first chapter starts from the beginning", async () => {
    await show({ primary: { kind: "first", url: "https://x.test/1" }, latestLabel: "Ch. 101" });
    expect(screen.getByRole("button", { name: "Read first chapter" })).toBeTruthy();
    expect(screen.getByText("Start from the beginning")).toBeTruthy();
  });
});
