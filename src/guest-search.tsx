import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, GuestHit } from "./api";
import { GuestCard, visitLine } from "./guest-card";
import { colors, radius, spacing } from "./theme";

/** Door fallback: find a guest by name or email and check them in when their QR won't scan. */
export function GuestSearch({ eventId }: { eventId: string }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<GuestHit | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  const { data, isFetching } = useQuery({
    queryKey: ["guest-search", eventId, q],
    queryFn: () => api.searchGuests(eventId, q),
    enabled: q.length >= 2,
  });
  const checkIn = useMutation({
    mutationFn: api.checkInTicket,
    onSuccess: () => {
      setOpen(null);
      qc.invalidateQueries({ queryKey: ["guest-search", eventId] });
      qc.invalidateQueries({ queryKey: ["host-live", eventId] });
    },
  });

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Find a guest</Text>
      <View style={styles.inputWrap}>
        <FeatherIcon name="search" size={16} color={colors.muted} />
        <TextInput
          testID="guest-search-input"
          value={text}
          onChangeText={setText}
          placeholder="Name or email"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        {isFetching ? <ActivityIndicator size="small" color={colors.brandPrimary} /> : null}
      </View>
      {checkIn.error ? <Text style={styles.err}>{checkIn.error.message}</Text> : null}
      {q.length >= 2 && data && data.length === 0 ? <Text style={styles.muted}>No ticket holders match “{q}”.</Text> : null}
      {(q.length >= 2 ? data ?? [] : []).map((g) => (
        <View key={g.ticket_id} style={styles.row} testID={`guest-hit-${g.ticket_id}`}>
          <Pressable style={styles.who} testID={`guest-open-${g.ticket_id}`} onPress={() => setOpen(g)}>
            {g.photo_url ? <Image source={{ uri: g.photo_url }} style={styles.avatar} /> : <View style={[styles.avatar, styles.noPhoto]}><FeatherIcon name="user" size={16} color={colors.muted} /></View>}
            <View style={{ flex: 1 }}>
            <Text style={styles.name}>{g.vip ? "⭐ " : ""}{g.name}{g.quantity > 1 ? ` +${g.quantity - 1}` : ""}</Text>
            {g.vip ? <Text style={styles.vip}>VIP{g.vip_note ? ` · ${g.vip_note}` : ""}</Text> : null}
            {g.ladies_free ? <Text style={styles.vip}>Ladies free · check ID</Text> : null}
            {g.birthday_soon ? <Text style={styles.vip}>🎂 Birthday this week</Text> : null}
            {g.note ? <Text style={styles.note} numberOfLines={1}>📝 {g.note}</Text> : null}
            <Text style={styles.muted} testID={`guest-visits-${g.ticket_id}`}>{visitLine(g.visits ?? 0, g.last_visit)}</Text>
            <Text style={styles.muted} numberOfLines={1}>{g.email} · #{g.ticket_id.slice(0, 8)}</Text>
            </View>
          </Pressable>
          {g.checked_in ? (
            <Text style={styles.done}>
              In{g.checked_in_at ? ` ${new Date(g.checked_in_at).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}` : ""}
            </Text>
          ) : (
            <Pressable testID={`guest-checkin-${g.ticket_id}`} disabled={checkIn.isPending} onPress={() => checkIn.mutate(g.ticket_id)} style={styles.btn}>
              <Text style={styles.btnText}>Check in</Text>
            </Pressable>
          )}
        </View>
      ))}
      <GuestCard eventId={eventId} g={open} onClose={() => setOpen(null)} onCheckIn={() => open && checkIn.mutate(open.ticket_id)} busy={checkIn.isPending} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  inputWrap: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm, height: 48, paddingHorizontal: spacing.md,
    borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  input: { flex: 1, color: colors.onSurface, fontSize: 15, height: 48 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider },
  name: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 44 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  noPhoto: { backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  muted: { color: colors.muted, fontSize: 13 },
  note: { color: colors.onSurfaceSecondary, fontSize: 12, fontStyle: "italic" },
  vip: { color: colors.brandPrimary, fontSize: 12, fontWeight: "800" },
  done: { color: colors.success, fontSize: 13, fontWeight: "700" },
  btn: { height: 44, paddingHorizontal: spacing.lg, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.brandPrimary },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 13 },
  err: { color: colors.error, fontSize: 13 },
});
