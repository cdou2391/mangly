import { StyleSheet, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ProgressCard } from "../ProgressCard";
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
