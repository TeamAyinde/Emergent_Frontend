import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { useAuth } from "./auth-context";
import { api, EventItem } from "./api";
import { CopiedBanner, shareLink } from "./share-link";
import { colors, radius, spacing } from "./theme";

const OPTIONS = [
  { key: "going", label: "Going" },
  { key: "maybe", label: "Maybe" },
  { key: "no", label: "Can't go" },
] as const;

/** Partiful-style RSVP, share link and email invites for an event. */
export function RsvpCard({ ev }: { ev: EventItem }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [emails, setEmails] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const { data } = useQuery({ queryKey: ["rsvps", ev.id], queryFn: () => api.rsvps(ev.id) });
  const rsvp = useMutation({
    mutationFn: (s: "going" | "maybe" | "no") => api.rsvp(ev.id, s),
    onSuccess: (d) => qc.setQueryData(["rsvps", ev.id], d),
  });
  const invite = useMutation({
    mutationFn: () => api.emailInvites(ev.id, emails.split(/[\s,;]+/).filter((e) => e.includes("@"))),
    onSuccess: (r) => {
      setEmails("");
      setMsg(`Invites sent to ${r.sent} friend${r.sent === 1 ? "" : "s"} ✉️` + (r.failed?.length ? ` · couldn't reach ${r.failed.join(", ")}` : ""));
    },
    onError: (e: Error) => setMsg(e.message),
  });
  const { user } = useAuth();
  const myCode = user?.role === "promoter" ? user.referral_code : null; // promoters share with their code built in
  const link = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/invite/${ev.id}${myCode ? `?code=${encodeURIComponent(myCode)}` : ""}`;
  const share = async () => {
    setMsg("");
    const when = new Date(ev.date).toLocaleString("en", { weekday: "short", month: "short", day: "numeric", hour: "numeric" });
    const r = await shareLink(link, ev.title, `Join me at ${ev.title} · ${when}`);
    if (r === "copied") setCopied(true);
    if (r === "failed") setMsg(`Couldn't share. Copy this link: ${link}`);
  };

  return (
    <View style={styles.card} testID="rsvp-card">
      <Text style={styles.title}>Are you going?</Text>
      <View style={styles.row}>
        {OPTIONS.map((o) => (
          <Pressable key={o.key} testID={`rsvp-${o.key}`} onPress={() => rsvp.mutate(o.key)}
            style={[styles.chip, data?.mine === o.key && styles.chipOn]}>
            <Text style={[styles.chipText, data?.mine === o.key && styles.chipTextOn]}>{o.label}</Text>
            <Text style={styles.count}>{data?.counts[o.key] ?? 0}</Text>
          </Pressable>
        ))}
      </View>
      {data?.going.length ? (
        <View style={styles.goingRow}>
          {data.going.slice(0, 6).map((g) => (
            <Pressable key={g.user_id} testID={`going-${g.user_id}`} onPress={() => router.push(`/member/${g.user_id}`)} hitSlop={6} style={styles.goingChip}>
              <Text style={styles.goingText}>{g.name.split(" ")[0]}</Text>
            </Pressable>
          ))}
          <Text style={styles.sub}>{data.counts.going > 6 ? `+${data.counts.going - 6} ` : ""}going</Text>
        </View>
      ) : null}
      <Pressable testID="share-invite" onPress={share} style={styles.share}>
        <FeatherIcon name="share-2" size={16} color={colors.onBrandPrimary} />
        <Text style={styles.shareText}>{myCode ? `Share with my code ${myCode}` : "Share invite link"}</Text>
      </Pressable>
      <View style={styles.inviteRow}>
        <TextInput testID="invite-emails" value={emails} onChangeText={(t) => { setEmails(t); setMsg(""); }} placeholder="Invite by email: a@x.com, b@y.com"
          placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
        <Pressable testID="invite-send" disabled={!emails.includes("@") || invite.isPending} onPress={() => invite.mutate()}
          style={[styles.send, (!emails.includes("@") || invite.isPending) && { opacity: 0.5 }]}>
          <FeatherIcon name="send" size={16} color={colors.onBrandPrimary} />
        </Pressable>
      </View>
      <CopiedBanner show={copied} onHide={() => setCopied(false)} />
      {msg ? <Text style={[styles.sub, invite.isError && { color: colors.error }]} testID="invite-msg" selectable>{msg}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  goingRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  goingChip: { minHeight: 32, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  goingText: { color: colors.onSurface, fontSize: 13, fontWeight: "700" },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  row: { flexDirection: "row", gap: spacing.sm },
  chip: { flex: 1, minHeight: 52, borderRadius: radius.md, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  chipText: { color: colors.muted, fontWeight: "800", fontSize: 13 },
  chipTextOn: { color: colors.brandPrimary },
  count: { color: colors.muted, fontSize: 11 },
  sub: { color: colors.muted, fontSize: 13 },
  share: { flexDirection: "row", gap: spacing.sm, height: 48, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: colors.brandPrimary },
  shareText: { color: colors.onBrandPrimary, fontWeight: "800" },
  inviteRow: { flexDirection: "row", gap: spacing.sm },
  input: { flex: 1, height: 48, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.onSurface, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  send: { width: 48, height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: colors.brandPrimary },
});
