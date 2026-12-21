import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

export type Badge = { month: string; rank: number; label: string };

/** Monthly leaderboard badges (top-3 promoter finishes). */
export function Badges({ badges, testID = "badges" }: { badges: Badge[]; testID?: string }) {
  if (!badges.length) return null;
  return (
    <View style={styles.row} testID={testID}>
      {badges.map((b) => (
        <View key={b.month} style={[styles.badge, b.rank === 1 && styles.gold]} testID={`badge-${b.month}`}>
          <FeatherIcon name="award" size={13} color={b.rank === 1 ? colors.onBrandPrimary : colors.brandPrimary} />
          <Text style={[styles.text, b.rank === 1 && { color: colors.onBrandPrimary }]}>{b.label}</Text>
        </View>
      ))}
    </View>
  );
}

/** Promote tab: the badges guests see on your profile. */
export function MyBadges() {
  const { data } = useQuery({ queryKey: ["my-profile"], queryFn: api.myProfile });
  return (
    <View style={styles.card} testID="my-badges">
      <Text style={styles.title}>Your badges</Text>
      {data?.badges?.length ? <Badges badges={data.badges} testID="my-badges-list" />
        : <Text style={styles.muted}>Finish a month in the top 3 on the leaderboard to earn a badge guests see on your profile.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.brandPrimary },
  gold: { backgroundColor: colors.brandPrimary },
  text: { color: colors.brandPrimary, fontSize: 12, fontWeight: "800" },
});
