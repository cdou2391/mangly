/** What the title page can open for reading, from where the reader is: one main action and the rest as quiet alternatives. */
export type ReadKind = "continue" | "first" | "latest" | "site";

export interface ReadAction {
  kind: ReadKind;
  url: string;
}

export interface ReadLinks {
  /** The reader has begun this title (is on a chapter after 0). */
  started: boolean;
  /** The page of the chapter last read, when it can be trusted. */
  continueUrl: string | null;
  firstUrl: string | null;
  latestUrl: string | null;
  /** The title's page on the site. */
  siteUrl: string | null;
}

/**
 * The one thing to put first, and everything else that can be opened, in a fixed order (first chapter, latest chapter, the site).
 * The main action is Continue when there is a page to continue from; otherwise it is where this reader would start: the latest
 * chapter for someone already reading, the first chapter for someone who has not started. The site itself is never the main action.
 */
export function readActions(links: ReadLinks): { primary: ReadAction | null; others: ReadAction[] } {
  const available: ReadAction[] = [];
  if (links.continueUrl) available.push({ kind: "continue", url: links.continueUrl });
  if (links.firstUrl) available.push({ kind: "first", url: links.firstUrl });
  if (links.latestUrl) available.push({ kind: "latest", url: links.latestUrl });
  if (links.siteUrl) available.push({ kind: "site", url: links.siteUrl });

  const order: ReadKind[] = links.continueUrl ? ["continue"] : links.started ? ["latest", "first"] : ["first", "latest"];
  const primary = order.map((kind) => available.find((a) => a.kind === kind)).find((a) => a !== undefined) ?? null;
  return { primary, others: available.filter((a) => a !== primary) };
}
