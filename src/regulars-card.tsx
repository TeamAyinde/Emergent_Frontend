import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

/** Host event screen: who comes to this weekly party most often, with one-tap VIP flagging. */
export function RegularsCard({ eventId }: { eventId: string }) {
  const qc = useQueryClient();
  const router = useRouter();
  const { data } = useQuery({ queryKey: ["regulars", eventId], queryFn: () => api.regulars(eventId) });
  const vip = useMutation({
    mutationFn: ({ uid, on }: { uid: string; on: boolean }) => (on ? api.flagVip(data!.venue_id, uid, "Weekly regular") : api.unflagVip(data!.venue_id, uid)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["regulars", eventId] }),
  });
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const reward = useMutation({
    mutationFn: (perk: "entry" | "drink") => api.rewardRegulars(eventId, perk, 5, note.trim()),
    onSuccess: (r) => (setNote(""), setMsg(r.sent ? `Sent to ${r.sent} regular${r.sent === 1 ? "" : "s"} ✓${r.skipped ? ` (${r.skipped} already have one)` : ""}` : "Your top regulars already have an unused reward.")),
    onError: (e: Error) => setMsg(e.message),
  });
  if (!data || data.weeks < 2) return null;

  return (
    <View style={styles.card} testID="regulars-card">
      <Text style={styles.title}>Regulars</Text>
      <Text style={styles.muted}>Most nights at this party across {data.weeks} weeks.</Text>
      {data.regulars.length === 0 ? <Text style={styles.muted}>Regulars will appear once guests check in on more than one night.</Text> : null}
      {data.regulars.map((r, i) => (
        <View key={r.user_id} style={styles.row} testID={`regular-${r.user_id}`}>
          <Text style={styles.rank}>{i + 1}</Text>
          <Pressable style={styles.who} onPress={() => router.push(`/member/${r.user_id}`)}>
            {r.photo_url ? <Image source={{ uri: r.photo_url }} style={styles.avatar} /> : <View style={[styles.avatar, styles.noPhoto]} />}
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
              <Text style={styles.muted}>{r.nights} night{r.nights === 1 ? "" : "s"} · last {new Date(r.last).toLocaleDateString("en", { month: "short", day: "numeric" })}</Text>
            </View>
          </Pressable>
          <Pressable testID={`regular-vip-${r.user_id}`} disabled={vip.isPending} onPress={() => vip.mutate({ uid: r.user_id, on: !r.vip })}
            style={[styles.vipBtn, r.vip && styles.vipOn]}>
            <Text style={[styles.vipText, r.vip && { color: colors.onBrandPrimary }]}>{r.vip ? "⭐ VIP" : "Make VIP"}</Text>
          </Pressable>
        </View>
      ))}
      {data.regulars.length ? (
        <TextInput testID="reward-note" value={note} onChangeText={setNote} maxLength={140} placeholder="Add a personal note (optional) — e.g. Thanks for every Friday!"
          placeholderTextColor={colors.muted} style={styles.noteInput} />
      ) : null}
      {data.regulars.length ? (
        <View style={styles.rewardRow}>
          {(["entry", "drink"] as const).map((p) => (
            <Pressable key={p} testID={`reward-${p}`} disabled={reward.isPending} onPress={() => { setMsg(""); reward.mutate(p); }} style={styles.rewardBtn}>
              <Text style={styles.rewardText}>Top 5: free {p}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {msg ? <Text style={styles.muted} testID="reward-msg">{msg}</Text> : null}
      {vip.error ? <Text style={[styles.muted, { color: colors.error }]}>{vip.error.message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider },
  rank: { color: colors.brandPrimary, fontWeight: "800", width: 20 },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44 },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  noPhoto: { backgroundColor: colors.surfaceTertiary, borderWidth: 1, borderColor: colors.border },
  name: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  vipBtn: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandPrimary, justifyContent: "center" },
  rewardRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  rewardBtn: { flex: 1, minHeight: 44, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  rewardText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 13 },
  vipOn: { backgroundColor: colors.brandPrimary },
  noteInput: { minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md,
    color: colors.onSurface, backgroundColor: colors.surface, marginTop: spacing.sm },
  vipText: { color: colors.brandPrimary, fontWeight: "800", fontSize: 12 },
});
