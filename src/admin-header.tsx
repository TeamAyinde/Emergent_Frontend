import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { colors, fonts, spacing } from "./theme";

/** Posh-style admin header: back button (and an optional action) on top, then a big lowercase title and a short line. */
export function AdminHeader({ title, subtitle, onBack, backTestID, right }: {
  title: string; subtitle?: string; onBack: () => void; backTestID?: string; right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.top}>
        <Pressable testID={backTestID} onPress={onBack} style={styles.back} accessibilityLabel="Back">
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        {right ?? null}
      </View>
      <Text style={styles.title} numberOfLines={2}>{title.toLowerCase()}</Text>
      {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: 2 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  title: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 40, letterSpacing: -0.9, lineHeight: 44 },
  sub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15 },
});
