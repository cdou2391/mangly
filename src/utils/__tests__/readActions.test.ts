import { readActions, type ReadLinks } from "../readActions";

const links = (over: Partial<ReadLinks> = {}): ReadLinks => ({ started: true, continueUrl: null, firstUrl: "f", latestUrl: "l", siteUrl: "s", ...over });
const kinds = (r: ReturnType<typeof readActions>) => ({ primary: r.primary?.kind ?? null, others: r.others.map((o) => o.kind) });

describe("readActions", () => {
  it("continues where the reader is when there is a page to continue from, and offers the rest quietly", () => {
    expect(kinds(readActions(links({ continueUrl: "c" })))).toEqual({ primary: "continue", others: ["first", "latest", "site"] });
  });

  it("starts someone who is reading at the latest chapter when there is no page to continue from", () => {
    expect(kinds(readActions(links()))).toEqual({ primary: "latest", others: ["first", "site"] });
  });

  it("starts someone who has not started at the first chapter", () => {
    expect(kinds(readActions(links({ started: false })))).toEqual({ primary: "first", others: ["latest", "site"] });
  });

  it("falls back to whichever end of the title it has", () => {
    expect(kinds(readActions(links({ started: false, firstUrl: null })))).toEqual({ primary: "latest", others: ["site"] });
    expect(kinds(readActions(links({ started: true, latestUrl: null })))).toEqual({ primary: "first", others: ["site"] });
  });

  it("never makes the site the main action, and has no main action when it is all there is", () => {
    expect(kinds(readActions(links({ firstUrl: null, latestUrl: null })))).toEqual({ primary: null, others: ["site"] });
    expect(kinds(readActions({ started: true, continueUrl: null, firstUrl: null, latestUrl: null, siteUrl: null }))).toEqual({ primary: null, others: [] });
  });

  it("keeps the other actions in a fixed order and carries each link", () => {
    const r = readActions(links({ continueUrl: "c" }));
    expect(r.others.map((o) => o.url)).toEqual(["f", "l", "s"]);
    expect(r.primary).toEqual({ kind: "continue", url: "c" });
  });
});
