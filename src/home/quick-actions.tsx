import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { colors, spacing } from "../theme";
import { PressScale } from "@/src/motion";

export type QuickAction = { key: string; label: string; icon?: string; emoji?: string; node?: ReactNode; onPress: () => void };

/** One-tap shortcuts under the greeting. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {actions.map((a) => (
        <PressScale key={a.key} testID={`quick-${a.key}`} onPress={a.onPress} style={styles.item}>
          <View style={styles.circle}>
            {a.node ? a.node : a.emoji ? (
              <Text style={[styles.emoji, a.emoji.length > 3 && styles.emojiPair]}>{a.emoji}</Text>
            ) : (
              <FeatherIcon name={a.icon as any} size={22} color={colors.brandPrimary} />
            )}
          </View>
          <Text style={styles.label} numberOfLines={2}>{a.label}</Text>
        </PressScale>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, gap: spacing.md },
  item: { width: 76, alignItems: "center", gap: 6 },
  emoji: { fontSize: 26, lineHeight: 32 },
  emojiPair: { fontSize: 19, lineHeight: 26, letterSpacing: -1.2 },
  circle: {
    width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  label: { color: colors.onSurfaceSecondary, fontSize: 11.5, fontWeight: "700", textAlign: "center" },
});
