import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

/** Host Studio: this month's updates ranked by likes + replies. */
export function UpdatesInsightCard() {
  const router = useRouter();
  const { data } = useQuery({ queryKey: ["updates-insights"], queryFn: api.updatesInsights });
  if (!data) return null;
  return (
    <View style={styles.card} testID="updates-insight">
      <Text style={styles.title}>Top updates · {data.month}</Text>
      <Text style={styles.muted}>{data.posts} post{data.posts === 1 ? "" : "s"} · ♥ {data.likes} · 💬 {data.replies}</Text>
      {data.top.length === 0 ? <Text style={styles.muted}>Post an update on your venue page to see what your crowd loves.</Text> : null}
      {data.top.map((u, i) => (
        <Pressable key={u.id} testID={`insight-${u.id}`} onPress={() => router.push(`/venue/${u.venue_id}`)} style={styles.row}>
          <Text style={styles.rank}>{i + 1}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.text} numberOfLines={2}>{u.text}</Text>
            <Text style={styles.muted}>{u.venue_name} · {new Date(u.created_at).toLocaleDateString("en", { month: "short", day: "numeric" })}</Text>
          </View>
          <View style={styles.stats}>
            <View style={styles.stat}><FeatherIcon name="heart" size={13} color={colors.error} /><Text style={styles.statText}>{u.likes}</Text></View>
            <View style={styles.stat}><FeatherIcon name="message-circle" size={13} color={colors.brandPrimary} /><Text style={styles.statText}>{u.reply_count}</Text></View>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider, minHeight: 44 },
  rank: { color: colors.brandPrimary, fontWeight: "800", width: 18 },
  text: { color: colors.onSurface, fontSize: 14 },
  stats: { gap: 4, alignItems: "flex-end" },
  stat: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { color: colors.onSurface, fontSize: 13, fontWeight: "700" },
});
