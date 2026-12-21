import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import FeatherIcon from "@react-native-vector-icons/feather";

import { colors, spacing } from "../theme";

export type QuickAction = { key: string; label: string; icon?: string; emoji?: string; node?: ReactNode; onPress: () => void };

/** One-tap shortcuts under the greeting. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {actions.map((a) => (
        <Pressable key={a.key} testID={`quick-${a.key}`} onPress={a.onPress} style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}>
          <View style={styles.circle}>
            {a.node ? a.node : a.emoji ? (
              <Text style={[styles.emoji, a.emoji.length > 3 && styles.emojiPair]}>{a.emoji}</Text>
            ) : (
              <FeatherIcon name={a.icon as any} size={22} color={colors.brandPrimary} />
            )}
          </View>
          <Text style={styles.label} numberOfLines={2}>{a.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, gap: spacing.md },
  item: { width: 76, alignItems: "center", gap: 6 },
  emoji: { fontSize: 26, lineHeight: 32 },
  emojiPair: { fontSize: 19, lineHeight: 26, letterSpacing: -2 },
  circle: {
    width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  label: { color: colors.onSurfaceSecondary, fontSize: 11.5, fontWeight: "700", textAlign: "center" },
});
