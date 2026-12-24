import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Cover } from "@/components/Cover";
import { nextLine, shortToGoLine, type ContinueCard } from "@/utils/continueReading";
import { palette } from "@/theme";

/** How far through a title a card is, 0 to 1: the chapters read out of the chapters read plus the ones still to go. */
const progressOf = (c: ContinueCard) => {
  const total = Math.floor(c.read) + c.toGo;
  return total > 0 ? Math.min(1, c.read / total) : 0;
};

/**
 * "CONTINUE READING": the titles you are part-way through, first on the Library so the way back into what you were reading is the
 * first thing there. One card each, swiped sideways: the cover, which chapter is next, how many are left and how far through you are.
 * Tapping a card opens that next chapter (the caller finds it), and the card shows it is working while it looks. Nothing renders
 * when there is nothing to continue.
 */
export function ContinueRail({
  cards,
  resumingId,
  onResume,
}: {
  cards: ContinueCard[];
  /** The title whose next chapter is being looked up, if any. */
  resumingId: number | null;
  onResume: (card: ContinueCard) => void | Promise<void>;
}) {
  if (cards.length === 0) return null;
  return (
    <View style={styles.wrap}>
      <Text accessibilityRole="header" style={styles.label}>
        CONTINUE READING
      </Text>
      <FlatList
        horizontal
        data={cards}
        keyExtractor={(c) => String(c.trackingId)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const busy = resumingId === item.trackingId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Continue ${item.title}`}
              accessibilityHint={item.hasSource ? "Opens the next chapter" : item.url ? "Opens the last chapter you read" : "Opens the title"}
              accessibilityState={{ busy, disabled: resumingId !== null }}
              disabled={resumingId !== null}
              onPress={() => void onResume(item)}
              style={({ pressed }) => [styles.card, (pressed || busy) && { opacity: 0.85 }]}
            >
              <Cover uri={item.coverUrl} style={styles.cover} />
              <View style={styles.body}>
                <Text numberOfLines={2} style={styles.title}>
                  {item.title}
                </Text>
                <Text numberOfLines={1} style={styles.next}>
                  {nextLine(item)}
                </Text>
                <Text numberOfLines={1} style={styles.togo}>
                  {shortToGoLine(item)}
                </Text>
                <View style={styles.track}>
                  <View testID={`continue-progress-${item.trackingId}`} style={[styles.fill, { width: `${Math.round(progressOf(item) * 100)}%` }]} />
                </View>
              </View>
              <View style={styles.play}>{busy ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons testID="play-icon" name="play" size={18} color="#fff" />}</View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 22 },
  label: { color: palette.muted, fontSize: 12, fontWeight: "800", letterSpacing: 2, paddingHorizontal: 20, marginBottom: 12 },
  list: { paddingHorizontal: 20, gap: 12 },
  card: { width: 300, flexDirection: "row", alignItems: "center", gap: 13, padding: 10, borderRadius: 16, backgroundColor: palette.card, borderWidth: 1, borderColor: "rgba(255,255,255,0.07)" },
  cover: { width: 66, height: 94, borderRadius: 9 },
  body: { flex: 1, minWidth: 0 },
  title: { color: palette.text, fontSize: 15.5, fontWeight: "800", letterSpacing: -0.2 },
  next: { color: palette.primary, fontSize: 13, fontWeight: "700", marginTop: 4 },
  togo: { color: palette.muted, fontSize: 12.5, marginTop: 2 },
  track: { height: 4, borderRadius: 2, backgroundColor: "#262626", marginTop: 9, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2, backgroundColor: palette.primary },
  play: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.primaryFill, alignItems: "center", justifyContent: "center" },
});
