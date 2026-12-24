import { palette } from "@/theme";

// Node's file and path modules, typed by hand: the app has no Node type definitions.
const fs = jest.requireActual("fs") as {
  readdirSync(path: string): string[];
  readFileSync(path: string, encoding: "utf8"): string;
  statSync(path: string): { isDirectory(): boolean };
};
const path = jest.requireActual("path") as { join(...parts: string[]): string; relative(from: string, to: string): string };

// Guards for the readability rules the app follows, so a later change cannot quietly break them.

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
/** WCAG contrast ratio between two #rrggbb colours. */
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const SURFACES = [palette.bg, palette.card, palette.raised];

describe("colour contrast", () => {
  it.each([["text", palette.text], ["muted", palette.muted], ["subtle", palette.subtle], ["danger", palette.danger], ["success", palette.success], ["primary", palette.primary]])(
    "%s is readable as text on every surface (4.5:1)",
    (_name, colour) => {
      for (const surface of SURFACES) expect(contrast(colour, surface)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("white is readable on the red used behind it", () => {
    expect(contrast("#FFFFFF", palette.primaryFill)).toBeGreaterThanOrEqual(4.5);
  });

  it("`faint` is too dim for words, which is why it is only used for icons and borders", () => {
    expect(contrast(palette.faint, palette.card)).toBeLessThan(4.5);
  });
});

const sources = (dir: string): string[] =>
  fs.readdirSync(dir).flatMap((name: string) => {
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) return name === "__tests__" ? [] : sources(file);
    return /\.tsx$/.test(name) ? [file] : [];
  });
const SRC = path.join(process.cwd(), "src");
const lines = sources(SRC).flatMap((f) => fs.readFileSync(f, "utf8").split("\n").map((text: string, i: number) => ({ where: `${path.relative(SRC, f)}:${i + 1}`, text })));

describe("rules the styles follow", () => {
  it("never sets words in `faint`", () => {
    expect(lines.filter((l) => /\bcolor: palette\.faint\b/.test(l.text) || /placeholderTextColor=\{palette\.faint\}/.test(l.text)).map((l) => l.where)).toEqual([]);
  });

  it("sets no text smaller than 12 (the sign-in footer's decorative tagline aside)", () => {
    const small = lines.filter((l) => /fontSize: (\d+(\.\d+)?)/.test(l.text) && Number(/fontSize: (\d+(\.\d+)?)/.exec(l.text)![1]) < 12);
    expect(small.map((l) => l.where).filter((w) => !w.startsWith("components/auth/AuthFooter"))).toEqual([]);
  });

  it("puts no white text on the bright red: backgrounds with text use primaryFill", () => {
    // `primary` as a background is only for things without words: dots, bars, the selected tab's bar, the new-alert dot.
    const allowed = [/dotOn:/, /fill:/, /dot:/, /indicator:/];
    const bad = lines.filter((l) => /backgroundColor: palette\.primary\b(?!Fill|Deep)/.test(l.text) && !allowed.some((a) => a.test(l.text)));
    expect(bad.map((l) => l.where)).toEqual([]);
  });
});
