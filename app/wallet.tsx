import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { ShareGiftButton } from "@/src/gift-share";
import { colors, radius, spacing } from "@/src/theme";

/** Rewards wallet: unused regulars rewards and birthday perks, in one place. */
export default function Wallet() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, isLoading, refetch, isRefetching } = useQuery({ queryKey: ["my-wallet"], queryFn: api.myWallet });

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="wallet-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>My rewards wallet</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={colors.brandPrimary} />}>
        <Text style={styles.muted}>Show this at the door. Staff redeem it from your guest card.</Text>
        {isLoading ? <ActivityIndicator color={colors.brandPrimary} /> : null}
        {data && !data.length ? (
          <View style={styles.empty} testID="wallet-empty">
            <Text style={styles.emptyTitle}>No rewards yet</Text>
            <Text style={styles.muted}>Become a regular at a weekly party or add your birthday in Edit profile to get treats from venues.</Text>
          </View>
        ) : null}
        {data?.map((r) => (
          <Pressable key={`${r.kind}-${r.id}`} testID={`wallet-${r.kind}-${r.id}`} style={styles.card}
            onPress={() => router.push(r.ticket_id ? `/ticket/${r.ticket_id}` : `/venue/${r.venue_id}`)}>
            <Text style={styles.emoji}>{r.kind === "birthday" ? "🎂" : "🥂"}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.cardTitle}>{r.title}</Text>
              {r.note ? <Text style={styles.note} testID={`wallet-note-${r.id}`}>“{r.note}”</Text> : null}
              <Text style={styles.muted}>
                {r.venue_name}{r.date ? ` · ${new Date(r.date).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })}` : ""}
                {r.expires_at ? ` · expires ${new Date(r.expires_at).toLocaleDateString("en", { month: "short", day: "numeric" })}` : ""}
              </Text>
            </View>
            {r.source === "welcome" ? <ShareGiftButton venueId={r.venue_id} venueName={r.venue_name} /> : null}
            <FeatherIcon name="chevron-right" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "700" },
  note: { color: colors.onSurface, fontSize: 13, fontStyle: "italic" },
  muted: { color: colors.muted, fontSize: 13 },
  empty: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, gap: spacing.xs },
  emptyTitle: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.brandTertiary,
    borderWidth: 1, borderColor: colors.brandPrimary, minHeight: 64 },
  emoji: { fontSize: 28 },
  cardTitle: { color: colors.onSurface, fontSize: 15, fontWeight: "800" },
});
