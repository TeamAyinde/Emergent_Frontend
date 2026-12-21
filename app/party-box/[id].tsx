import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { label12, s } from "@/src/dining";
import { startCheckout } from "@/src/payments";
import { colors, spacing } from "@/src/theme";

/** Add a bakery/patisserie party box to a club table night: pick a box and a ready-by time, then pay. */
export default function PartyBox() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: tables } = useQuery({ queryKey: ["mine-tables"], queryFn: () => api.myTables() });
  const table = tables?.find((t) => t.id === id);
  const night = table ? new Date(table.event_date).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }) : "";
  const { data: boxes, error } = useQuery({ queryKey: ["party-boxes", id], queryFn: () => api.partyBoxes(id!), enabled: !!id });
  const [pick, setPick] = useState<number | null>(null);
  const [time, setTime] = useState("");
  const box = pick != null ? boxes?.[pick] : undefined;
  const { data: slots } = useQuery({ queryKey: ["pickup-slots", box?.partner_id, night], queryFn: () => api.pickupSlots(box!.partner_id, night), enabled: !!box && !!night });
  const order = useMutation({
    mutationFn: async () => {
      const o = await api.orderPickup(box!.partner_id, { date: night, time, lines: [{ item_id: box!.item.id, qty: 1 }], table_booking_id: id });
      await startCheckout({ kind: "pickup", request_id: o.id }, router);
      return o;
    },
  });
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="party-box-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Add a party box</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        {table ? <Text style={s.muted}>For your table {table.table_id} · {table.event_title} at {table.venue_name}</Text> : null}
        {error ? <Text style={s.err}>{(error as Error).message}</Text> : null}
        {boxes && !boxes.length ? <View style={s.card}><Text style={s.muted}>No party boxes available yet — check back soon.</Text></View> : null}
        {boxes?.map((b, i) => (
          <Pressable key={`${b.partner_id}-${b.item.id}`} testID={`party-box-${i}`} onPress={() => { setPick(i); setTime(""); }}
            style={[s.card, pick === i && { borderColor: colors.brandPrimary, borderWidth: 2 }]}>
            <Text style={s.title}>{b.item.name}</Text>
            <Text style={s.muted}>{b.partner_name}{b.city ? ` · ${b.city}` : ""} · ${b.item.price.toFixed(2)}</Text>
          </Pressable>
        ))}
        {box ? (
          <View style={s.card}>
            <Text style={s.title}>Ready by</Text>
            <View style={s.slotWrap}>
              {(slots ?? []).map((sl) => (
                <Pressable key={sl.time} testID={`party-box-slot-${sl.time}`} disabled={sl.left <= 0} onPress={() => setTime(sl.time)}
                  style={[s.chip, time === sl.time && s.chipOn, sl.left <= 0 && { opacity: 0.4 }]}>
                  <Text style={[s.chipText, time === sl.time && s.chipTextOn]}>{label12(sl.time)}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable testID="party-box-pay" disabled={!time || order.isPending} onPress={() => order.mutate()} style={[s.btn, !time && { opacity: 0.5 }]}>
              <Text style={s.btnText}>{order.isPending ? "Booking…" : time ? `Pay $${box.item.price.toFixed(2)}` : "Choose a time"}</Text>
            </Pressable>
            {order.error ? <Text style={s.err} testID="party-box-error">{order.error.message}</Text> : null}
          </View>
        ) : null}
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
