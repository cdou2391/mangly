import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReadAction, ReadKind } from "@/utils/readActions";
import { palette } from "@/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const ICON: Record<ReadKind, IconName> = {
  continue: "play",
  first: "play-skip-back-outline",
  latest: "book-outline",
  site: "open-outline",
};

/**
 * How to read this title, in order of what a reader wants: one big button for the obvious next step (continue where they are, or
 * start from the right end), and the other ways in as a row of quiet tiles under it. Opening any of them never changes progress.
 */
export function ReadActions({
  primary,
  others,
  progressLabel,
  siteName,
  onOpen,
}: {
  primary: ReadAction | null;
  others: ReadAction[];
  /** Where the reader is ("Ch. 10"), shown under Continue. */
  progressLabel: string | null;
  siteName: string | null;
  onOpen: (url: string) => void;
}) {
  if (!primary && others.length === 0) return null;
  const main = primary
    ? primary.kind === "continue"
      ? { label: "Continue reading", sub: progressLabel }
      : primary.kind === "first"
        ? { label: "Read first chapter", sub: null }
        : { label: "Read latest chapter", sub: null }
    : null;

  return (
    <View style={styles.wrap}>
      {primary && main ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={main.label}
          onPress={() => onOpen(primary.url)}
          style={({ pressed }) => [styles.primary, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name={ICON[primary.kind]} size={20} color="#fff" />
          <View>
            <Text style={styles.primaryText}>{main.label}</Text>
            {main.sub ? <Text style={styles.primarySub}>{main.sub}</Text> : null}
          </View>
        </Pressable>
      ) : null}
      {others.length > 0 ? (
        <View style={styles.tiles}>
          {others.map((o) => {
            const site = o.kind === "site";
            const label = o.kind === "first" ? "First chapter" : o.kind === "latest" ? "Latest chapter" : "Open site";
            return (
              <Pressable
                key={o.kind}
                accessibilityRole={site ? "link" : "button"}
                accessibilityLabel={site ? `Open on ${siteName ?? "the source site"}` : o.kind === "first" ? "Read first chapter" : "Read latest chapter"}
                onPress={() => onOpen(o.url)}
                style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}
              >
                <Ionicons name={ICON[o.kind]} size={20} color={palette.text} />
                <Text numberOfLines={1} style={styles.tileText}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  primary: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, minHeight: 58, paddingVertical: 8, borderRadius: 16, backgroundColor: palette.primaryFill },
  primaryText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  primarySub: { color: "rgba(255,255,255,0.86)", fontSize: 12.5, fontWeight: "600", marginTop: 1 },
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, alignItems: "center", justifyContent: "center", gap: 5, minHeight: 64, paddingHorizontal: 6, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)", backgroundColor: palette.card },
  tileText: { color: "#D7D7DA", fontSize: 13, fontWeight: "700" },
});
