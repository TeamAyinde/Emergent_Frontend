import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { colors, radius, spacing } from "./theme";

export type FlyerStyle = "poster" | "minimal" | "story";
const STYLES: { key: FlyerStyle; label: string }[] = [
  { key: "poster", label: "Bold poster" },
  { key: "minimal", label: "Minimal" },
  { key: "story", label: "Story 9:16" },
];

/** Pick a layout and open the printable flyer (promoter code optional). */
export function FlyerPicker({ eventId, code, testID = "flyer" }: { eventId: string; code?: string | null; testID?: string }) {
  const [style, setStyle] = useState<FlyerStyle>("poster");
  const [note, setNote] = useState("");
  const url = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/flyer/${eventId}?style=${style}${code ? `&code=${encodeURIComponent(code)}` : ""}`;

  const open = async () => {
    setNote("");
    if (Platform.OS === "web") {
      if (!window.open(url, "_blank")) setNote("Your browser blocked the flyer tab — allow pop-ups and try again.");
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      setNote("Couldn't open the flyer. Try again.");
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {STYLES.map((s) => (
          <Pressable key={s.key} testID={`${testID}-style-${s.key}`} onPress={() => setStyle(s.key)} style={[styles.chip, style === s.key && styles.on]}>
            <Text style={[styles.chipText, style === s.key && styles.onText]}>{s.label}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable testID={`${testID}-open`} onPress={open} style={styles.btn}>
        <FeatherIcon name="printer" size={16} color={colors.onBrandPrimary} />
        <Text style={styles.btnText}>{style === "story" ? "Open story flyer" : "Printable flyer"}</Text>
      </Pressable>
      <Text style={styles.muted}>{style === "story" ? "Sized for Instagram & WhatsApp stories — screenshot or save as PDF." : "Letter size — print or save as PDF."}</Text>
      {note ? <Text style={[styles.muted, { color: colors.error }]} testID={`${testID}-note`}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "stretch", gap: spacing.sm },
  row: { flexDirection: "row", gap: spacing.xs },
  chip: { flex: 1, minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  on: { backgroundColor: colors.brandTertiary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontSize: 12, fontWeight: "700" },
  onText: { color: colors.brandPrimary },
  btn: { minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, flexDirection: "row", gap: spacing.sm, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 12, textAlign: "center" },
});
