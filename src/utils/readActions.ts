/**
 * What the title page can open for reading, from where the reader is: one main action and the rest as quiet alternatives.
 * - next: the chapter after the one you are on; current: the chapter you are on; both found by number in the title's chapter list.
 * - continue: the page last opened from the app (can be stale), used when the chapter list is not available.
 */
export type ReadKind = "next" | "current" | "continue" | "first" | "latest" | "site";

export interface ReadAction {
  kind: ReadKind;
  url: string;
}

export interface ReadLinks {
  /** The reader has begun this title (is on a chapter after 0). */
  started: boolean;
  nextUrl: string | null;
  currentUrl: string | null;
  continueUrl: string | null;
  firstUrl: string | null;
  latestUrl: string | null;
  /** The title's page on the site. */
  siteUrl: string | null;
}

/**
 * The one thing to put first, and everything else that can be opened, in a fixed order (current chapter, first, latest, site).
 * For someone who has started the main action is the next chapter; with nothing after it (caught up) the chapter they are on;
 * with no chapter list, the last page they opened; then the latest chapter. Someone who has not started gets the first chapter.
 * The site itself is never the main action.
 */
export function readActions(links: ReadLinks): { primary: ReadAction | null; others: ReadAction[] } {
  const all: ReadAction[] = [];
  const add = (kind: ReadKind, url: string | null) => url && all.push({ kind, url });
  add("next", links.nextUrl);
  add("current", links.currentUrl);
  add("continue", links.continueUrl);
  add("first", links.firstUrl);
  add("latest", links.latestUrl);
  add("site", links.siteUrl);

  const order: ReadKind[] = links.started ? ["next", "current", "continue", "latest", "first"] : ["first", "latest"];
  const primary = order.map((kind) => all.find((a) => a.kind === kind)).find((a) => a !== undefined) ?? null;
  // "Continue" is the stale stand-in for next/current, so it is only ever the main action; the others are tiles.
  const tileOrder: ReadKind[] = ["current", "first", "latest", "site"];
  const others = tileOrder.map((kind) => all.find((a) => a.kind === kind)).filter((a): a is ReadAction => a !== undefined && a !== primary);
  return { primary, others };
}
