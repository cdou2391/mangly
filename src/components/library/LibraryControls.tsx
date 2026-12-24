import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { OptionSheet } from "@/components/OptionSheet";
import { SORTS, type SortKey } from "@/utils/libraryView";
import { palette } from "@/theme";

/**
 * The search field and the sort button above the Library list. The search is only among the titles already in the library,
 * so it needs no button: the list narrows as you type.
 */
export function LibraryControls({
  query,
  onQuery,
  sort,
  onSort,
}: {
  query: string;
  onQuery: (text: string) => void;
  sort: SortKey;
  onSort: (sort: SortKey) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const current = SORTS.find((s) => s.key === sort) ?? SORTS[0];

  return (
    <View style={styles.row}>
      <View style={[styles.bar, focused && styles.focused]}>
        <Ionicons name="search" size={19} color={focused ? palette.text : palette.faint} />
        <TextInput
          value={query}
          onChangeText={onQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel="Search your library"
          placeholder="Search your library"
          placeholderTextColor={palette.subtle}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={80}
          selectionColor={palette.primary}
          style={styles.input}
        />
        {query.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => onQuery("")}>
            <Ionicons name="close-circle" size={19} color={palette.faint} />
          </Pressable>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort: ${current.label}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.sort, sort !== "behind" && styles.sortActive, pressed && { opacity: 0.8 }]}
      >
        <Ionicons name="swap-vertical" size={20} color={sort !== "behind" ? "#fff" : palette.text} />
      </Pressable>

      <OptionSheet
        visible={open}
        title="SORT BY"
        options={SORTS}
        value={sort}
        onSelect={onSort}
        onClose={() => setOpen(false)}
        closeLabel="Close sort options"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, marginBottom: 14 },
  bar: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, height: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: palette.card, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" },
  focused: { borderColor: palette.primary },
  input: { flex: 1, color: palette.text, fontSize: 15.5, paddingVertical: 0, height: "100%" },
  sort: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: palette.card, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" },
  sortActive: { backgroundColor: palette.primaryFill, borderColor: palette.primaryFill },
});
