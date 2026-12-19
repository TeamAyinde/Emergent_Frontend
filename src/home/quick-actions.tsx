import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import FeatherIcon from "@react-native-vector-icons/feather";

import { colors, spacing } from "../theme";

export type QuickAction = { key: string; label: string; icon: string; onPress: () => void };

/** One-tap shortcuts under the greeting. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {actions.map((a) => (
        <Pressable key={a.key} testID={`quick-${a.key}`} onPress={a.onPress} style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}>
          <View style={styles.circle}>
            <FeatherIcon name={a.icon as any} size={22} color={colors.brandPrimary} />
          </View>
          <Text style={styles.label} numberOfLines={1}>{a.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, gap: spacing.md },
  item: { width: 72, alignItems: "center", gap: 6 },
  circle: {
    width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  label: { color: colors.onSurfaceSecondary, fontSize: 12, fontWeight: "600" },
});
