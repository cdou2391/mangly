import { readActions, type ReadLinks } from "../readActions";

const links = (over: Partial<ReadLinks> = {}): ReadLinks => ({ started: true, nextUrl: null, currentUrl: null, continueUrl: null, firstUrl: "f", latestUrl: "l", siteUrl: "s", ...over });
const kinds = (r: ReturnType<typeof readActions>) => ({ primary: r.primary?.kind ?? null, others: r.others.map((o) => o.kind) });

describe("readActions with the title's chapter list", () => {
  const listed = (over: Partial<ReadLinks> = {}) => links({ nextUrl: "n", currentUrl: "c", ...over });

  it("makes the next chapter the main action, with your own chapter first among the tiles", () => {
    expect(kinds(readActions(listed()))).toEqual({ primary: "next", others: ["current", "first", "latest", "site"] });
  });

  it("falls back to the chapter you are on when there is nothing after it", () => {
    expect(kinds(readActions(listed({ nextUrl: null })))).toEqual({ primary: "current", others: ["first", "latest", "site"] });
  });

  it("prefers the next chapter to a page saved from an earlier visit, and keeps that page out of the tiles", () => {
    const r = readActions(listed({ continueUrl: "saved" }));
    expect(r.primary).toEqual({ kind: "next", url: "n" });
    expect(r.others.map((o) => o.url)).not.toContain("saved");
  });

  it("starts someone who has not started at the first chapter whatever the list says", () => {
    expect(kinds(readActions(listed({ started: false })))).toEqual({ primary: "first", others: ["current", "latest", "site"] });
  });
});

describe("readActions without it", () => {
  it("continues from the saved page when there is one, and offers the rest quietly", () => {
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
    expect(kinds(readActions({ started: true, nextUrl: null, currentUrl: null, continueUrl: null, firstUrl: null, latestUrl: null, siteUrl: null }))).toEqual({ primary: null, others: [] });
  });

  it("keeps the other actions in a fixed order and carries each link", () => {
    const r = readActions(links({ continueUrl: "c" }));
    expect(r.others.map((o) => o.url)).toEqual(["f", "l", "s"]);
    expect(r.primary).toEqual({ kind: "continue", url: "c" });
  });
});
