import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, ListingClaim } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";

/** Admin: businesses asking to take over their listing. Call the number on the listing to confirm, then approve. */
export default function AdminClaims() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["admin-claims"], queryFn: () => api.adminClaims(), enabled: user?.role === "admin" });
  const decide = useMutation({
    mutationFn: ({ id, d }: { id: string; d: "approve" | "reject" }) => api.adminDecideClaim(id, d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-claims"] });
      qc.invalidateQueries({ queryKey: ["venues"] });
    },
  });
  if (user?.role !== "admin") return <View style={[styles.root, styles.center]}><Text style={styles.muted}>Admins only.</Text></View>;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="claims-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Listing claims</Text>
        <View style={{ width: 40 }} />
      </View>
      {isLoading ? <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing.xl }} /> : (
        <FlatList
          data={data ?? []}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}
          ListHeaderComponent={<Text style={styles.muted}>Call the business on the listing's own number to confirm the person works there before approving.</Text>}
          ListEmptyComponent={<Text style={[styles.muted, { textAlign: "center", marginTop: spacing.xl }]}>No claims waiting.</Text>}
          renderItem={({ item }) => <ClaimRow c={item} busy={decide.isPending} onDecide={(d) => decide.mutate({ id: item.id, d })} onOpen={() => router.push(`/venue/${item.venue_id}`)} />}
        />
      )}
      {decide.error ? <Text style={[styles.err, { padding: spacing.lg }]}>{decide.error instanceof Error ? decide.error.message : "Failed"}</Text> : null}
    </View>
  );
}

function ClaimRow({ c, busy, onDecide, onOpen }: { c: ListingClaim; busy: boolean; onDecide: (d: "approve" | "reject") => void; onOpen: () => void }) {
  return (
    <View style={styles.card} testID={`claim-${c.id}`}>
      <Pressable onPress={onOpen}><Text style={styles.name}>{c.venue_name} · {c.venue_city}</Text></Pressable>
      {c.venue_phone ? (
        <Pressable onPress={() => Linking.openURL(`tel:${c.venue_phone!.replace(/[^+\d]/g, "")}`)}>
          <Text style={styles.link}>Listing phone: {c.venue_phone}</Text>
        </Pressable>
      ) : <Text style={styles.muted}>No phone on the listing</Text>}
      <Text style={styles.body}>{c.user_name} · {c.user_email}{c.user_phone ? ` · ${c.user_phone}` : ""}</Text>
      {c.note ? <Text style={styles.body}>“{c.note}”</Text> : null}
      <View style={styles.actions}>
        <Pressable testID={`claim-approve-${c.id}`} disabled={busy} onPress={() => onDecide("approve")} style={[styles.btn, styles.approve]}>
          <Text style={styles.approveText}>Approve</Text>
        </Pressable>
        <Pressable testID={`claim-reject-${c.id}`} disabled={busy} onPress={() => onDecide("reject")} style={styles.btn}>
          <Text style={styles.rejectText}>Reject</Text>
        </Pressable>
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
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  err: { color: colors.error },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  name: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  body: { color: colors.onSurfaceSecondary, fontSize: 14 },
  link: { color: colors.brandPrimary, fontSize: 14, fontWeight: "700" },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  btn: { flex: 1, height: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  approve: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  approveText: { color: colors.onBrandPrimary, fontWeight: "800" },
  rejectText: { color: colors.onSurface, fontWeight: "700" },
});
