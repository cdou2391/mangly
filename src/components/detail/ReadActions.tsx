import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReadAction, ReadKind } from "@/utils/readActions";
import { palette } from "@/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const ICON: Record<ReadKind, IconName> = {
  next: "play",
  current: "bookmark-outline",
  continue: "play",
  first: "play-skip-back-outline",
  latest: "book-outline",
  site: "open-outline",
};

/**
 * How to read this title, in order of what a reader wants: one big button for the obvious next step (the next chapter, or
 * wherever else the reader should start) with the title's site as a small square beside it, and the other ways in as a row of
 * quiet tiles under it. Opening any of them never changes progress.
 */
export function ReadActions({
  primary,
  others,
  currentLabel,
  nextLabel,
  latestLabel,
  siteName,
  onOpen,
}: {
  primary: ReadAction | null;
  others: ReadAction[];
  /** The chapter the reader is on ("Ch. 10"), when they have started. */
  currentLabel: string | null;
  /** The chapter after it ("Ch. 11"), when the title's chapter list has one. */
  nextLabel: string | null;
  /** The newest chapter ("Ch. 101"), when known. */
  latestLabel?: string | null;
  siteName: string | null;
  onOpen: (url: string) => void;
}) {
  if (!primary && others.length === 0) return null;
  const main = primary ? bigButton(primary.kind, currentLabel, nextLabel, currentLabel !== null, latestLabel ?? null) : null;
  // The site is only ever a way out, so beside the big button it is a small square; without a big button it is a tile like the rest.
  const site = primary ? others.find((o) => o.kind === "site") : undefined;
  const tiles = others.filter((o) => o !== site);

  return (
    <View style={styles.wrap}>
      {primary && main ? (
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={main.label}
            onPress={() => onOpen(primary.url)}
            style={({ pressed }) => [styles.primary, pressed && { opacity: 0.85 }]}
          >
            <Ionicons name={ICON[primary.kind]} size={20} color="#fff" />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.primaryText}>{main.label}</Text>
              {main.sub ? <Text style={styles.primarySub}>{main.sub}</Text> : null}
            </View>
          </Pressable>
          {site ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={tileText("site", currentLabel, siteName).spoken}
              onPress={() => onOpen(site.url)}
              style={({ pressed }) => [styles.siteButton, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name={ICON.site} size={22} color={palette.text} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {tiles.length > 0 ? (
        <View style={styles.tiles}>
          {tiles.map((o) => {
            const tile = tileText(o.kind, currentLabel, siteName);
            return (
              <Pressable
                key={o.kind}
                accessibilityRole={o.kind === "site" ? "link" : "button"}
                accessibilityLabel={tile.spoken}
                onPress={() => onOpen(o.url)}
                style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}
              >
                <Ionicons name={ICON[o.kind]} size={18} color={palette.text} />
                <Text numberOfLines={1} style={styles.tileText}>
                  {tile.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function bigButton(kind: ReadKind, current: string | null, next: string | null, started: boolean, latest: string | null): { label: string; sub: string | null } {
  switch (kind) {
    case "next":
      return { label: next ? `Read ${next}` : "Read next chapter", sub: current ? `You're on ${current}` : null };
    case "current":
      return { label: current ? `Read ${current} again` : "Read this chapter", sub: "You're caught up" };
    case "continue":
      return { label: "Continue reading", sub: current };
    case "first":
      return { label: "Read first chapter", sub: "Start from the beginning" };
    default:
      // Not started and no way found to the first chapter: say so, rather than a button that quietly opens the end of the story.
      return { label: latest && !started ? `Read latest chapter (${latest})` : "Read latest chapter", sub: started ? null : "The first chapter isn't available yet" };
  }
}

/** Short on screen (four tiles share a row), full for a screen reader. */
function tileText(kind: ReadKind, current: string | null, site: string | null): { label: string; spoken: string } {
  switch (kind) {
    case "current":
      return { label: current ?? "Current", spoken: current ? `Read ${current}` : "Read the chapter you are on" };
    case "first":
      return { label: "First", spoken: "Read first chapter" };
    case "latest":
      return { label: "Latest", spoken: "Read latest chapter" };
    default:
      return { label: "Site", spoken: `Open on ${site ?? "the source site"}` };
  }
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  top: { flexDirection: "row", gap: 8, alignItems: "stretch" },
  primary: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, minHeight: 56, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 16, backgroundColor: palette.primaryFill },
  siteButton: { width: 56, alignItems: "center", justifyContent: "center", borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)", backgroundColor: palette.card },
  primaryText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  primarySub: { color: "rgba(255,255,255,0.86)", fontSize: 12.5, fontWeight: "600", marginTop: 1 },
  tiles: { flexDirection: "row", gap: 8 },
  // Icon beside the label, not above it: a row of tiles is 44 points tall instead of 64.
  tile: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 44, paddingHorizontal: 6, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)", backgroundColor: palette.card },
  tileText: { color: "#D7D7DA", fontSize: 13, fontWeight: "700" },
});
