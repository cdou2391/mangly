import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { palette } from "@/theme";

/**
 * A short list to choose one thing from, in a sheet that rises from the bottom: a heading, the options, a tick on the current one.
 * Choosing closes it; so does a tap outside it or the Back button.
 */
export function OptionSheet<K extends string>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
  closeLabel = "Close",
}: {
  visible: boolean;
  title: string;
  options: { key: K; label: string }[];
  value: K;
  onSelect: (key: K) => void;
  onClose: () => void;
  /** What a screen reader calls the tap-outside area. */
  closeLabel?: string;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel={closeLabel} style={styles.backdrop} onPress={onClose}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {options.map((o) => {
            const on = o.key === value;
            return (
              <Pressable
                key={o.key}
                accessibilityRole="radio"
                accessibilityState={{ selected: on, checked: on }}
                accessibilityLabel={o.label}
                onPress={() => {
                  onSelect(o.key);
                  onClose();
                }}
                style={({ pressed }) => [styles.option, pressed && { backgroundColor: palette.raised }]}
              >
                <Text style={[styles.optionText, on && styles.optionOn]}>{o.label}</Text>
                {on ? <Ionicons name="checkmark" size={20} color={palette.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { backgroundColor: palette.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 18, paddingBottom: 28, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  title: { color: palette.muted, fontSize: 12, fontWeight: "800", letterSpacing: 2, paddingHorizontal: 22, marginBottom: 8 },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, paddingHorizontal: 22 },
  optionText: { color: "#D7D7DA", fontSize: 16, fontWeight: "600" },
  optionOn: { color: palette.text, fontWeight: "800" },
});
