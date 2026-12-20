import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Linking, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, LeadRow } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";

const PERIODS = [7, 30, 90];

/** Admin: how many people Nocturne sent to each business (taps on Call, Directions, Website, Email).
 *  Sales uses it to get unclaimed businesses to claim their page and take bookings in the app. */
export default function AdminLeads() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [unclaimed, setUnclaimed] = useState(true);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-leads", days, unclaimed],
    queryFn: () => api.adminLeads(days, unclaimed),
    enabled: user?.role === "admin",
  });
  if (user?.role !== "admin") return <View style={[styles.root, styles.center]}><Text style={styles.muted}>Admins only.</Text></View>;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="leads-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Leads sent to businesses</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.filters}>
        {PERIODS.map((d) => (
          <Pressable key={d} testID={`leads-days-${d}`} onPress={() => setDays(d)} style={[styles.chip, days === d && styles.chipOn]}>
            <Text style={[styles.chipText, days === d && styles.chipTextOn]}>{d} days</Text>
          </Pressable>
        ))}
        <Pressable testID="leads-unclaimed" onPress={() => setUnclaimed((u) => !u)} style={[styles.chip, unclaimed && styles.chipOn]}>
          <Text style={[styles.chipText, unclaimed && styles.chipTextOn]}>Unclaimed only</Text>
        </Pressable>
      </View>
      {isLoading ? <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing.xl }} /> : (
        <FlatList
          data={data?.venues ?? []}
          keyExtractor={(r) => r.venue_id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}
          ListHeaderComponent={
            <View style={styles.kpis}>
              <Kpi label="Taps" value={data?.total ?? 0} />
              <Kpi label="Calls" value={data?.calls ?? 0} />
              <Kpi label="Businesses" value={data?.venues.length ?? 0} />
            </View>
          }
          ListEmptyComponent={<Text style={[styles.muted, { textAlign: "center", marginTop: spacing.xl }]}>No taps yet in this period. They show up as members call or get directions.</Text>}
          renderItem={({ item }) => <LeadCard r={item} days={days} onOpen={() => router.push(`/venue/${item.venue_id}`)} />}
        />
      )}
    </View>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

function pitch(r: LeadRow, days: number) {
  const parts = [r.calls && `${r.calls} call${r.calls === 1 ? "" : "s"}`, r.directions && `${r.directions} directions request${r.directions === 1 ? "" : "s"}`,
    r.website && `${r.website} website visit${r.website === 1 ? "" : "s"}`].filter(Boolean).join(", ");
  return `Hi ${r.name} team — in the last ${days} days Nocturne sent you ${parts || `${r.total} customers`}` +
    `${r.people ? ` from ${r.people} member${r.people === 1 ? "" : "s"}` : ""}. ` +
    "Claim your free page on Nocturne to take table bookings and guest list in the app, post your events and update your photos: " +
    "open your page in the app and tap “Claim this page”.";
}

function LeadCard({ r, days, onOpen }: { r: LeadRow; days: number; onOpen: () => void }) {
  const status = r.verified ? "Verified" : r.claim_pending ? "Claim pending" : "Unclaimed";
  return (
    <View style={styles.card} testID={`lead-${r.venue_id}`}>
      <View style={styles.rowBetween}>
        <Pressable onPress={onOpen} style={{ flex: 1 }}><Text style={styles.name} numberOfLines={1}>{r.name}</Text></Pressable>
        <View style={[styles.badge, r.verified && styles.badgeOn]}><Text style={[styles.badgeText, r.verified && styles.badgeTextOn]}>{status}</Text></View>
      </View>
      <Text style={styles.muted}>{[r.category, r.city].filter(Boolean).join(" · ")}</Text>
      <Text style={styles.body}>
        📞 {r.calls} call{r.calls === 1 ? "" : "s"} · 📍 {r.directions} directions · 🌐 {r.website} · ✉️ {r.email_taps}
        {r.people ? `  ·  ${r.people} member${r.people === 1 ? "" : "s"}` : ""}
      </Text>
      <View style={styles.actions}>
        {r.phone ? (
          <Pressable testID={`lead-call-${r.venue_id}`} onPress={() => Linking.openURL(`tel:${r.phone!.replace(/[^+\d]/g, "")}`)} style={[styles.btn, styles.btnOn]}>
            <Text style={styles.btnTextOn}>Call business</Text>
          </Pressable>
        ) : null}
        {!r.verified ? (
          <Pressable testID={`lead-pitch-${r.venue_id}`} onPress={() => Share.share({ message: pitch(r, days) })} style={styles.btn}>
            <Text style={styles.btnText}>Share pitch</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "700" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurface, fontSize: 13, fontWeight: "600" },
  chipTextOn: { color: colors.onBrandPrimary },
  kpis: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.sm },
  kpi: { flex: 1, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  kpiValue: { color: colors.brandPrimary, fontSize: 24, fontWeight: "800" },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  name: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  body: { color: colors.onSurfaceSecondary, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  badgeOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  badgeText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  badgeTextOn: { color: colors.onBrandPrimary },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  btn: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  btnOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  btnText: { color: colors.onSurface, fontWeight: "700" },
  btnTextOn: { color: colors.onBrandPrimary, fontWeight: "800" },
});
