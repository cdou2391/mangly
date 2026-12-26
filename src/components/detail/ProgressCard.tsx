import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { palette } from "@/theme";

/**
 * Where the reader is in a title, at a glance: "Ch. 10 of 223", how far behind, a bar, then the way to change it (`children`,
 * the chapter editor) and a quiet shortcut to mark everything read.
 */
export function ProgressCard({
  read,
  latest,
  progress,
  behindBy,
  markLabel,
  markBusy,
  onMark,
  children,
}: {
  /** The chapter the reader is on ("Ch. 10"), or null when not started. */
  read: string | null;
  /** The newest chapter ("Ch. 223"), or null when unknown. */
  latest: string | null;
  /** 0 to 1, or null when it cannot be told. */
  progress: number | null;
  /** Chapters still to read; null when it cannot be told. */
  behindBy: number | null;
  /** Label of the mark-as-read shortcut ("Mark Ch. 223 as read"); null when there is nothing to catch up on. */
  markLabel: string | null;
  markBusy: boolean;
  onMark: () => void;
  children: ReactNode;
}) {
  const caughtUp = behindBy === 0 && read !== null;
  // Someone who has not started is not "behind" on anything: say how many chapters there are to read, without the warning colour.
  const toRead = read === null && behindBy ? behindBy : null;
  const count = (n: number) => `${n} ${n === 1 ? "chapter" : "chapters"}`;
  const spoken = [read ? `You are on ${read}` : "Not started", latest ? `of ${latest}` : null, read === null ? (toRead ? `${count(toRead)} to read` : null) : behindBy ? `${count(behindBy)} behind` : caughtUp ? "caught up" : null]
    .filter(Boolean)
    .join(", ");

  return (
    <View style={styles.card}>
      <View accessible accessibilityLabel={spoken} style={styles.head}>
        <View style={styles.where}>
          <Text style={styles.now}>{read ?? "Not started"}</Text>
          {latest ? <Text style={styles.of}>of {latest}</Text> : null}
        </View>
        {toRead ? (
          <View style={styles.toRead}>
            <Text style={styles.toReadText}>{toRead > 999 ? "999+" : toRead} to read</Text>
          </View>
        ) : behindBy ? (
          <View style={styles.behind}>
            <Text style={styles.behindText}>{behindBy > 999 ? "999+" : behindBy} behind</Text>
          </View>
        ) : caughtUp ? (
          <View style={styles.caught}>
            <Ionicons name="checkmark-circle" size={16} color={palette.success} />
            <Text style={styles.caughtText}>Caught up</Text>
          </View>
        ) : null}
      </View>
      {progress !== null ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
      ) : null}
      <View style={styles.editor}>{children}</View>
      {markLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={markLabel}
          disabled={markBusy}
          hitSlop={8}
          onPress={onMark}
          style={({ pressed }) => [styles.mark, (pressed || markBusy) && { opacity: 0.7 }]}
        >
          <Ionicons name="checkmark-done" size={18} color={palette.muted} />
          <Text style={styles.markText}>{markLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, backgroundColor: palette.card, borderWidth: 1, borderColor: "rgba(255,255,255,0.07)", padding: 16 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  where: { flexDirection: "row", alignItems: "baseline", gap: 8, flexShrink: 1 },
  now: { color: palette.text, fontSize: 22, fontWeight: "800", letterSpacing: -0.3 },
  of: { color: palette.muted, fontSize: 15, fontWeight: "600" },
  behind: { borderRadius: 9, borderWidth: 1, borderColor: "rgba(255,42,42,0.4)", backgroundColor: "rgba(255,42,42,0.12)", paddingHorizontal: 10, paddingVertical: 4 },
  behindText: { color: palette.primary, fontSize: 13, fontWeight: "800" },
  toRead: { borderRadius: 9, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)", paddingHorizontal: 10, paddingVertical: 4 },
  toReadText: { color: palette.muted, fontSize: 13, fontWeight: "700" },
  caught: { flexDirection: "row", alignItems: "center", gap: 5 },
  caughtText: { color: palette.success, fontSize: 13, fontWeight: "700" },
  track: { height: 5, borderRadius: 3, backgroundColor: "#262626", marginTop: 14, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3, backgroundColor: palette.primary },
  editor: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.07)" },
  mark: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 14, minHeight: 36 },
  markText: { color: palette.muted, fontSize: 14, fontWeight: "700" },
});
