import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";

/** Admin: requests from the Concierge services page (visitors and members). Members' requests also open their chat. */
export default function ConciergeRequests() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [status, setStatus] = useState<"new" | "handled">("new");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-concierge-requests", status], queryFn: () => api.adminConciergeRequests(status), enabled: user?.role === "admin",
  });
  const done = useMutation({
    mutationFn: (id: string) => api.markConciergeHandled(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-concierge-requests"] }),
  });
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="cr-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Concierge requests</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.tabs}>
        {(["new", "handled"] as const).map((s) => (
          <Pressable key={s} onPress={() => setStatus(s)} style={[styles.chip, status === s && styles.chipOn]} testID={`cr-tab-${s}`}>
            <Text style={[styles.chipText, status === s && styles.chipTextOn]}>{s === "new" ? "New" : "Handled"}</Text>
          </Pressable>
        ))}
      </View>
      {isLoading ? <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing.xl }} /> : (
        <FlatList
          data={data ?? []}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["3xl"] }}
          ListEmptyComponent={<Text style={styles.muted}>{status === "new" ? "No new requests." : "Nothing handled yet."}</Text>}
          renderItem={({ item: r }) => (
            <View style={styles.card} testID={`cr-${r.id}`}>
              <View style={styles.row}>
                <Text style={styles.service}>{r.service_label}</Text>
                <Text style={styles.muted}>{new Date(r.created_at).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</Text>
              </View>
              <Text style={styles.name}>{r.name}{r.user_id ? " · member" : " · visitor"}</Text>
              <Text style={styles.muted}>{[r.date, r.guests ? `${r.guests} guests` : "", r.city].filter(Boolean).join(" · ")}</Text>
              <Text style={styles.body}>{r.details}</Text>
              <View style={styles.actions}>
                {r.phone ? <Pressable style={styles.btn} onPress={() => Linking.openURL(`tel:${r.phone!.replace(/[^+\d]/g, "")}`)}><Text style={styles.btnText}>Call {r.phone}</Text></Pressable> : null}
                {r.email ? <Pressable style={styles.btn} onPress={() => Linking.openURL(`mailto:${r.email}?subject=${encodeURIComponent(`Your Nocturne request: ${r.service_label}`)}`)}><Text style={styles.btnText}>Email</Text></Pressable> : null}
                {r.user_id ? <Pressable style={styles.btn} onPress={() => router.push(`/admin/thread/${r.user_id}?name=${encodeURIComponent(r.name)}`)}><Text style={styles.btnText}>Open chat</Text></Pressable> : null}
                {r.status === "new" ? (
                  <Pressable style={[styles.btn, styles.btnOn]} onPress={() => done.mutate(r.id)} testID={`cr-done-${r.id}`}><Text style={styles.btnTextOn}>Mark handled</Text></Pressable>
                ) : null}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurface, fontWeight: "700", fontSize: 13 },
  chipTextOn: { color: colors.onBrandPrimary },
  card: { gap: 6, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  service: { color: colors.brandPrimary, fontSize: 13, fontWeight: "800", flex: 1 },
  name: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  body: { color: colors.onSurfaceSecondary, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 12 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.xs },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  btnOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  btnText: { color: colors.onSurface, fontWeight: "700", fontSize: 13 },
  btnTextOn: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 13 },
});
