import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, MenuItem } from "@/src/api";
import { label12, niceDay, s } from "@/src/dining";
import { colors, spacing } from "@/src/theme";

/** Bakery / patisserie owners: today's and upcoming pickup orders, plus their pickup menu. */
export default function HostPickups() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { data: orders } = useQuery({ queryKey: ["host-pickups"], queryFn: api.hostPickups, refetchInterval: 60000 });
  const { data: shops } = useQuery({ queryKey: ["my-shops"], queryFn: api.myShops });
  const [confirm, setConfirm] = useState<string | null>(null);
  const refund = useMutation({
    mutationFn: (id: string) => api.refundPickup(id, "Sold out"),
    onSuccess: () => { setConfirm(null); qc.invalidateQueries({ queryKey: ["host-pickups"] }); },
  });
  const set = useMutation({
    mutationFn: ({ id, st }: { id: string; st: "ready" | "picked_up" | "delivered" }) => api.hostPickupStatus(id, st),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["host-pickups"] }),
  });
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="host-pickups-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Pastry pickups</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        {shops && !shops.length ? (
          <View style={s.card}><Text style={s.muted}>No bakery or patisserie is linked to your account yet — ask Nocturne support to connect your shop.</Text></View>
        ) : null}
        <View style={s.card} testID="host-pickups">
          <Text style={s.title}>Orders</Text>
          {orders && !orders.length ? <Text style={s.muted}>No upcoming pickups.</Text> : null}
          {orders?.map((o) => (
            <View key={o.id} style={s.row} testID={`host-pickup-${o.id}`}>
              <Text style={s.text}>{niceDay(o.date)} {label12(o.time)} · code {o.code}{o.paid ? ` · paid $${(o.total ?? 0).toFixed(2)}` : " · pay at pickup"}</Text>
              <Text style={s.muted}>{o.guest_name} — {o.items} · {o.status.replace("_", " ")}{o.refund_status === "refund_pending" ? " (refund being processed)" : ""}</Text>
              {o.table_note ? <Text style={s.muted}>🎉 {o.table_note}</Text> : null}
              {o.paid && ["requested", "ready"].includes(o.status) ? (
                <Pressable testID={`host-pickup-refund-${o.id}`} disabled={refund.isPending}
                  onPress={() => (confirm === o.id ? refund.mutate(o.id) : setConfirm(o.id))} style={s.link}>
                  <Text style={[s.linkText, { color: colors.error }]}>
                    {confirm === o.id ? `Tap again to refund $${(o.total ?? 0).toFixed(2)}` : `Sold out · refund $${(o.total ?? 0).toFixed(2)}`}
                  </Text>
                </Pressable>
              ) : null}
              {refund.error && confirm === o.id ? <Text style={s.err}>{refund.error.message}</Text> : null}
              {o.table_note && ["requested", "ready"].includes(o.status) ? (
                <Pressable testID={`host-pickup-delivered-${o.id}`} onPress={() => set.mutate({ id: o.id, st: "delivered" })} style={s.btn}>
                  <Text style={s.btnText}>Delivered to the table</Text>
                </Pressable>
              ) : null}
              {o.status === "requested" ? (
                <Pressable testID={`host-pickup-ready-${o.id}`} onPress={() => set.mutate({ id: o.id, st: "ready" })} style={s.ghost}><Text style={s.linkText}>Mark ready</Text></Pressable>
              ) : o.status === "ready" ? (
                <Pressable testID={`host-pickup-picked-${o.id}`} onPress={() => set.mutate({ id: o.id, st: "picked_up" })} style={s.ghost}><Text style={s.linkText}>Picked up</Text></Pressable>
              ) : null}
            </View>
          ))}
        </View>
        {shops?.map((p) => <MenuEditor key={p.id} pid={p.id} name={p.name} menu={p.menu ?? []} />)}
      </ScrollView>
    </View>
  );
}

function MenuEditor({ pid, name, menu }: { pid: string; name: string; menu: MenuItem[] }) {
  const qc = useQueryClient();
  const toRows = (ms: MenuItem[]) => ms.map((m) => ({ id: m.id, name: m.name, price: String(m.price), party_box: !!m.party_box }));
  const [rows, setRows] = useState(toRows(menu));
  useEffect(() => setRows(toRows(menu)), [menu]);
  const valid = rows.every((r) => r.name.trim() && Number(r.price) >= 0.5);
  const save = useMutation({
    mutationFn: () => api.setMenu(pid, rows.map((r) => ({ id: r.id || undefined, name: r.name.trim(), price: Number(r.price), party_box: r.party_box }))),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-shops"] }),
  });
  const upd = (i: number, k: "name" | "price" | "party_box", v: string | boolean) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <View style={s.card} testID={`menu-editor-${pid}`}>
      <Text style={s.title}>{name} · pickup menu</Text>
      <Text style={s.muted}>With a menu, members pay in the app and just grab their order. Leave it empty to take requests and charge at pickup. Tap 🎉 to offer an item as a party box members can add to their club table night.</Text>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center" }}>
          <TextInput testID={`menu-name-${i}`} value={r.name} onChangeText={(v) => upd(i, "name", v)} maxLength={60} placeholder="Item"
            placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
          <TextInput testID={`menu-price-${i}`} value={r.price} onChangeText={(v) => upd(i, "price", v.replace(/[^0-9.]/g, ""))} keyboardType="decimal-pad"
            placeholder="$" placeholderTextColor={colors.muted} style={[s.input, { width: 80 }]} />
          <Pressable testID={`menu-box-${i}`} onPress={() => upd(i, "party_box", !r.party_box)} hitSlop={4}
            style={[s.chip, { minWidth: 56 }, r.party_box && s.chipOn]} accessibilityState={{ selected: r.party_box }}>
            <Text style={[s.chipText, r.party_box && s.chipTextOn]}>{r.party_box ? "🎉 Box" : "Box"}</Text>
          </Pressable>
          <Pressable testID={`menu-remove-${i}`} onPress={() => setRows((rs) => rs.filter((_, j) => j !== i))} style={s.link} hitSlop={8}>
            <FeatherIcon name="x" size={18} color={colors.muted} />
          </Pressable>
        </View>
      ))}
      <Pressable testID={`menu-add-${pid}`} onPress={() => setRows((rs) => [...rs, { id: "", name: "", price: "", party_box: false }])} style={s.link}>
        <Text style={s.linkText}>+ Add item</Text>
      </Pressable>
      <Pressable testID={`menu-save-${pid}`} disabled={!valid || save.isPending} onPress={() => save.mutate()} style={[s.btn, !valid && { opacity: 0.5 }]}>
        <Text style={s.btnText}>{save.isPending ? "Saving…" : save.isSuccess ? "Saved ✓" : "Save menu"}</Text>
      </Pressable>
      {save.error ? <Text style={s.err}>{save.error.message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: colors.onSurface, fontSize: 18, fontWeight: "800" },
});
