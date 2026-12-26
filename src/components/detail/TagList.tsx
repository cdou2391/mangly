import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "@/theme";

/** How many tags show before the rest are folded behind "+N". */
export const TAGS_SHOWN = 6;

/**
 * A title's tags as small quiet chips, tinted rather than outlined so they do not look like the controls around them. Past
 * `limit` (TAGS_SHOWN unless given) the rest are behind a "+N" chip that opens them all.
 */
export function TagList({ tags, limit = TAGS_SHOWN }: { tags: string[]; limit?: number }) {
  const [all, setAll] = useState(false);
  const hidden = Math.max(0, tags.length - limit);
  const shown = all ? tags : tags.slice(0, limit);
  return (
    <View style={styles.wrap}>
      {shown.map((tag) => (
        <View key={tag} accessible accessibilityLabel={tag} style={styles.tag}>
          <Text style={styles.text}>{tag}</Text>
        </View>
      ))}
      {hidden > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={all ? "Show fewer tags" : `Show ${hidden} more ${hidden === 1 ? "tag" : "tags"}`}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          onPress={() => setAll((v) => !v)}
          style={[styles.tag, styles.more]}
        >
          <Text style={[styles.text, styles.moreText]}>{all ? "Less" : `+${hidden}`}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { borderRadius: 8, backgroundColor: "rgba(255,255,255,0.07)", paddingHorizontal: 10, paddingVertical: 5 },
  text: { color: "#C8C8CC", fontSize: 12.5, fontWeight: "600" },
  more: { backgroundColor: "transparent", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", paddingVertical: 4 },
  moreText: { color: palette.text, fontWeight: "800" },
});
