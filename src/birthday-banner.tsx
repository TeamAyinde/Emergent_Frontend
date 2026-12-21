import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

/** Home: "Your birthday week" with nearby venues that offer a birthday perk. */
export function BirthdayBanner() {
  const router = useRouter();
  const { data } = useQuery({ queryKey: ["birthday-week"], queryFn: api.birthdayWeek });
  if (!data?.active) return null;
  const d = data.days_until ?? 0;
  const when = d === 0 ? "is today" : d > 0 ? `is in ${d} day${d === 1 ? "" : "s"}` : `was ${-d} day${d === -1 ? "" : "s"} ago`;

  return (
    <View style={styles.card} testID="birthday-banner">
      <Text style={styles.title}>🎂 Your birthday week</Text>
      <Text style={styles.sub}>Your birthday {when}. Celebrate at a venue with a birthday perk.</Text>
      {data.venues.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
          {data.venues.map((v) => (
            <Pressable key={v.id} testID={`bday-venue-${v.id}`} onPress={() => router.push(`/venue/${v.id}`)} style={styles.venue}>
              <Text style={styles.venueName} numberOfLines={1}>{v.name}</Text>
              <Text style={styles.perk} numberOfLines={2}>{v.birthday_perk}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : <Text style={styles.sub}>No venues near you list a birthday perk yet. Ask your host at the door!</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.md, gap: spacing.xs, borderRadius: radius.lg,
    backgroundColor: colors.brandTertiary, borderWidth: 1, borderColor: colors.brandPrimary },
  title: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  sub: { color: colors.onSurfaceSecondary, fontSize: 13 },
  venue: { width: 180, minHeight: 64, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary, gap: 2 },
  venueName: { color: colors.onSurface, fontWeight: "800", fontSize: 14 },
  perk: { color: colors.brandPrimary, fontSize: 12, fontWeight: "700" },
});
