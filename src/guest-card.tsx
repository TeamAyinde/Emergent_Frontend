import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, GuestHit } from "./api";
import { colors, radius, spacing } from "./theme";

/** Door profile card: photo + bio so staff recognise the guest; flags ladies' free spots for an ID check. */
/** "First visit" / "3rd visit · last came Dec 5" (earlier check-ins at this venue). */
export function visitLine(visits: number, last?: string | null) {
  if (!visits) return "First visit here";
  const n = visits + 1;
  const ord = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${ord} visit${last ? ` · last came ${new Date(last).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}` : ""}`;
}

function BirthdayPerk({ eventId, g }: { eventId: string; g: GuestHit }) {
  const qc = useQueryClient();
  const [sent, setSent] = useState<string | null>(g.birthday_perk ?? null);
  const offer = useMutation({
    mutationFn: (perk: "bottle" | "entry") => api.birthdayPerk(eventId, g.ticket_id, perk),
    onSuccess: (_, perk) => { setSent(perk); qc.invalidateQueries({ queryKey: ["guest-search", eventId] }); },
  });
  const canOffer = g.spend != null; // owners/admins (door staff don't see spend)
  return (
    <View style={styles.bday} testID="guest-card-birthday">
      <Text style={styles.bdayText}>🎂 Birthday this week</Text>
      {sent ? <Text style={styles.muted} testID="guest-card-perk">Offered {sent === "bottle" ? "a free bottle" : "free entry"} ✓</Text> : canOffer ? (
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {(["bottle", "entry"] as const).map((p) => (
            <Pressable key={p} testID={`perk-${p}`} disabled={offer.isPending} onPress={() => offer.mutate(p)} style={styles.perkBtn}>
              <Text style={styles.perkText}>{p === "bottle" ? "Free bottle" : "Free entry"}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {offer.error ? <Text style={styles.err}>{offer.error.message}</Text> : null}
    </View>
  );
}

function RewardRow({ eventId, g }: { eventId: string; g: GuestHit }) {
  const qc = useQueryClient();
  const [used, setUsed] = useState(false);
  const use = useMutation({
    mutationFn: () => api.useReward(eventId, g.ticket_id),
    onSuccess: () => { setUsed(true); qc.invalidateQueries({ queryKey: ["guest-search", eventId] }); },
  });
  return (
    <View style={styles.bday} testID="guest-card-reward">
      <Text style={styles.bdayText}>🥂 Regular's reward: free {g.reward}</Text>
      {used ? <Text style={styles.muted}>Redeemed ✓</Text> : (
        <Pressable testID="reward-redeem" disabled={use.isPending} onPress={() => use.mutate()} style={styles.perkBtn}>
          <Text style={styles.perkText}>{use.isPending ? "Redeeming…" : "Redeem now"}</Text>
        </Pressable>
      )}
      {use.error ? <Text style={styles.err}>{use.error.message}</Text> : null}
    </View>
  );
}

function NoteBox({ eventId, g }: { eventId: string; g: GuestHit }) {
  const qc = useQueryClient();
  const [text, setText] = useState(g.note ?? "");
  const [saved, setSaved] = useState(false);
  useEffect(() => { setText(g.note ?? ""); setSaved(false); }, [g.ticket_id, g.note]);
  const save = useMutation({
    mutationFn: () => api.saveGuestNote(eventId, g.ticket_id, text),
    onSuccess: () => { setSaved(true); qc.invalidateQueries({ queryKey: ["guest-search", eventId] }); },
  });
  return (
    <View style={styles.noteWrap}>
      <Text style={styles.noteLabel}>PRIVATE NOTE · ONLY YOUR TEAM SEES THIS</Text>
      <TextInput testID="guest-note-input" value={text} onChangeText={(t) => { setSaved(false); setText(t); }} maxLength={300} multiline
        placeholder="e.g. Regular, likes the VIP booth" placeholderTextColor={colors.muted} style={styles.noteInput} />
      <Pressable testID="guest-note-save" disabled={save.isPending || text === (g.note ?? "")} onPress={() => save.mutate()} style={styles.noteBtn}>
        <Text style={styles.noteBtnText}>{save.isPending ? "Saving…" : saved ? "Saved ✓" : "Save note"}</Text>
      </Pressable>
      {save.error ? <Text style={styles.err}>{save.error.message}</Text> : null}
    </View>
  );
}

export function GuestCard({ eventId, g, onClose, onCheckIn, busy }: { eventId: string; g: GuestHit | null; onClose: () => void; onCheckIn: () => void; busy: boolean }) {
  return (
    <Modal visible={!!g} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Pressable style={styles.backdrop} onPress={onClose} testID="guest-card-backdrop">
        {g ? (
          <Pressable style={styles.card} testID="guest-card" onPress={() => {}}>
            <Pressable testID="guest-card-close" onPress={onClose} style={styles.close} hitSlop={8}>
              <FeatherIcon name="x" size={20} color={colors.onSurface} />
            </Pressable>
            {g.photo_url ? (
              <Image source={{ uri: g.photo_url }} style={styles.photo} testID="guest-card-photo" />
            ) : (
              <View style={[styles.photo, styles.initials]}><Text style={styles.initialsText}>{g.name.slice(0, 1).toUpperCase()}</Text></View>
            )}
            <Text style={styles.name}>{g.vip ? "⭐ " : ""}{g.name}{g.quantity > 1 ? ` +${g.quantity - 1}` : ""}</Text>
            {g.city ? <Text style={styles.muted}>{g.city}</Text> : null}
            <Text style={styles.visits} testID="guest-card-visits">{visitLine(g.visits ?? 0, g.last_visit)}</Text>
            {g.spend != null ? (
              <Text style={styles.muted} testID="guest-card-spend">
                Spent ${g.spend.toLocaleString("en", { maximumFractionDigits: 0 })} here{g.favorite_table ? ` · favourite table ${g.favorite_table}` : ""}
              </Text>
            ) : null}
            {g.vip ? <Text style={styles.vip}>VIP{g.vip_note ? ` · ${g.vip_note}` : ""}</Text> : null}
            {g.birthday_soon ? <BirthdayPerk eventId={eventId} g={g} /> : null}
            {g.reward ? <RewardRow eventId={eventId} g={g} /> : null}
            {g.ladies_free ? (
              <View style={styles.idCheck} testID="guest-card-idcheck">
                <FeatherIcon name="alert-circle" size={16} color={colors.onBrandPrimary} />
                <Text style={styles.idText}>Ladies free spot — check ID before entry</Text>
              </View>
            ) : null}
            <Text style={styles.bio} testID="guest-card-bio">{g.bio || "No bio yet."}</Text>
            <Text style={styles.muted}>{g.email} · #{g.ticket_id.slice(0, 8)}</Text>
            <NoteBox eventId={eventId} g={g} />
            {g.checked_in ? (
              <Text style={styles.done}>Already checked in</Text>
            ) : (
              <Pressable testID="guest-card-checkin" disabled={busy} onPress={onCheckIn} style={styles.btn}>
                <Text style={styles.btnText}>{busy ? "Checking in…" : "Check in"}</Text>
              </Pressable>
            )}
          </Pressable>
        ) : null}
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  close: { position: "absolute", top: spacing.md, right: spacing.md, width: 44, height: 44, alignItems: "center", justifyContent: "center", zIndex: 1 },
  photo: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.surface },
  initials: { alignItems: "center", justifyContent: "center" },
  initialsText: { color: colors.brandPrimary, fontSize: 48, fontWeight: "800" },
  name: { color: colors.onSurface, fontSize: 20, fontWeight: "800", textAlign: "center" },
  muted: { color: colors.muted, fontSize: 13, textAlign: "center" },
  vip: { color: colors.brandPrimary, fontSize: 13, fontWeight: "800" },
  visits: { color: colors.onSurface, fontSize: 14, fontWeight: "700" },
  bio: { color: colors.onSurfaceSecondary, fontSize: 15, textAlign: "center" },
  idCheck: { flexDirection: "row", gap: spacing.sm, alignItems: "center", padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.brandPrimary },
  idText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 13 },
  done: { color: colors.success, fontSize: 14, fontWeight: "700" },
  btn: { alignSelf: "stretch", height: 48, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.brandPrimary },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 15 },
  bday: { alignSelf: "stretch", alignItems: "center", gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.brandPrimary },
  bdayText: { color: colors.onSurface, fontWeight: "800", fontSize: 14 },
  perkBtn: { minHeight: 44, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, justifyContent: "center" },
  perkText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 13 },
  noteWrap: { alignSelf: "stretch", gap: spacing.xs },
  noteLabel: { color: colors.muted, fontSize: 11, letterSpacing: 1, fontWeight: "700" },
  noteInput: { minHeight: 64, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.onSurface,
    padding: spacing.md, fontSize: 14, textAlignVertical: "top" },
  noteBtn: { alignSelf: "flex-end", minHeight: 44, paddingHorizontal: spacing.lg, justifyContent: "center" },
  noteBtnText: { color: colors.brandPrimary, fontWeight: "800", fontSize: 14 },
  err: { color: colors.error, fontSize: 13 },
});
