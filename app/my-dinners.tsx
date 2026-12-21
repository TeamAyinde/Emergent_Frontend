import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { startCheckout } from "@/src/payments";
import { DinnerRow, label12, niceDay, s } from "@/src/dining";
import { colors, spacing } from "@/src/theme";

export default function MyDinners() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { data: dinners } = useQuery({ queryKey: ["my-dinners"], queryFn: api.myDinners });
  const { data: pickups } = useQuery({ queryKey: ["my-pickups"], queryFn: api.myPickups });
  const cxD = useMutation({ mutationFn: api.cancelDinner, onSuccess: () => qc.invalidateQueries({ queryKey: ["my-dinners"] }) });
  const rebook = useMutation({ mutationFn: api.rebookDinner, onSuccess: () => qc.invalidateQueries({ queryKey: ["my-dinners"] }) });
  const cxP = useMutation({ mutationFn: api.cancelPickup, onSuccess: () => qc.invalidateQueries({ queryKey: ["my-pickups"] }) });
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="my-dinners-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Dining & pickups</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        <View style={s.card} testID="my-dinners">
          <Text style={s.title}>Dinner reservations</Text>
          {rebook.isSuccess ? <Text style={s.muted} testID="dinner-rebook-ok">Rebooked {niceDay(rebook.data.date)} at {label12(rebook.data.time)} ✓</Text> : null}
          {rebook.error ? <Text style={s.err} testID="dinner-rebook-error">{rebook.error.message}</Text> : null}
          {dinners && !dinners.length ? <Text style={s.muted}>No reservations yet — find A-grade spots under Explore → Restaurants.</Text> : null}
          {dinners?.map((d) => (
            <DinnerRow key={d.id} d={d} actions={
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                {d.event_id && ["requested", "confirmed"].includes(d.status) ? (
                  <Pressable testID={`dinner-club-link-${d.id}`} onPress={() => router.push(`/event/${d.event_id}`)} style={s.link}>
                    <Text style={s.linkText}>Club table →</Text>
                  </Pressable>
                ) : null}
                {d.status === "pending_deposit" ? (
                  <Pressable testID={`dinner-pay-deposit-${d.id}`} onPress={() => startCheckout({ kind: "dinner", request_id: d.id }, router)} style={s.link}>
                    <Text style={s.linkText}>Pay ${(d.deposit ?? 0).toFixed(2)} deposit</Text>
                  </Pressable>
                ) : null}
                {d.past && d.status === "confirmed" ? (
                  <Pressable testID={`dinner-rebook-${d.id}`} disabled={rebook.isPending} onPress={() => rebook.mutate(d.id)} style={s.link}>
                    <Text style={s.linkText}>↻ Rebook next {new Date(`${d.date}T12:00:00`).toLocaleDateString("en", { weekday: "long" })}</Text>
                  </Pressable>
                ) : null}
                {d.status === "confirmed" && !d.reviewed && d.past ? (
                  <Pressable testID={`dinner-rate-${d.id}`} onPress={() => router.push(`/rate-dinner/${d.id}`)} style={s.link}>
                    <Text style={s.linkText}>⭐ Rate dinner</Text>
                  </Pressable>
                ) : null}
                {["pending_deposit", "requested", "confirmed"].includes(d.status) && !d.past ? (
                  <Pressable testID={`dinner-cancel-${d.id}`} onPress={() => cxD.mutate(d.id)} style={s.link}><Text style={[s.linkText, { color: colors.muted }]}>Cancel</Text></Pressable>
                ) : null}
              </View>
            } />
          ))}
        </View>
        <View style={s.card} testID="my-pickups">
          <Text style={s.title}>Pastry pickups</Text>
          {pickups && !pickups.length ? <Text style={s.muted}>No pickups yet — order ahead from bakeries and patisseries on the Luxe board.</Text> : null}
          {pickups?.map((o) => (
            <View key={o.id} style={s.row} testID={`pickup-${o.id}`}>
              <Text style={s.text}>{o.partner_name} · {niceDay(o.date)} {label12(o.time)} · code {o.code}</Text>
              {o.table_note ? <Text style={s.muted}>🎉 {o.table_note}</Text> : null}
              <Text style={s.muted}>{o.items}{o.total ? ` · $${o.total.toFixed(2)}${o.paid ? " paid" : ""}` : ""} · {o.status === "pending_payment" ? "awaiting payment" : o.status.replace("_", " ")}</Text>
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                {o.status === "pending_payment" ? (
                  <Pressable testID={`pickup-pay-${o.id}`} onPress={() => startCheckout({ kind: "pickup", request_id: o.id }, router)} style={s.link}>
                    <Text style={s.linkText}>Pay now</Text>
                  </Pressable>
                ) : null}
                {["pending_payment", "requested"].includes(o.status) && !o.paid ? (
                  <Pressable testID={`pickup-cancel-${o.id}`} onPress={() => cxP.mutate(o.id)} style={s.link}><Text style={[s.linkText, { color: colors.muted }]}>Cancel</Text></Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: colors.onSurface, fontSize: 18, fontWeight: "800" },
});
