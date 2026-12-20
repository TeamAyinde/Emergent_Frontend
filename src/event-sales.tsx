import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from "react-native";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, EventItem, EventTier, PricePreview } from "./api";
import { colors, radius, spacing } from "./theme";
import { LuxButton } from "./ui";

/** Private event: ask for the password before showing anything else. */
export function PrivateLock({ eventId, onUnlock }: { eventId: string; onUnlock: (pw: string) => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setErr("");
    setBusy(true);
    try {
      await api.unlockEvent(eventId, pw.trim());
      onUnlock(pw.trim());
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Wrong password");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.card} testID="private-lock">
      <View style={styles.row}>
        <FeatherIcon name="lock" size={18} color={colors.brandPrimary} />
        <Text style={styles.title}>Private event</Text>
      </View>
      <Text style={styles.body}>Enter the password from the host to see the details and get tickets.</Text>
      <TextInput testID="private-password" value={pw} onChangeText={setPw} placeholder="Password" placeholderTextColor={colors.muted}
        secureTextEntry autoCapitalize="none" onSubmitEditing={go} style={styles.input} />
      {err ? <Text style={styles.err}>{err}</Text> : null}
      <LuxButton testID="private-unlock" label="Unlock" loading={busy} onPress={go} />
    </View>
  );
}

/** Ticket types: early bird, general, VIP… (sold-out or not-yet-open types are greyed out). */
export function TierPicker({ tiers, value, onChange }: { tiers: EventTier[]; value?: string; onChange: (id: string) => void }) {
  return (
    <View style={{ gap: spacing.sm }} testID="tier-picker">
      {tiers.map((t) => {
        const on = value === t.id;
        const ends = t.ends_at ? new Date(t.ends_at) : null;
        const sub = !t.on_sale ? t.note : [
          t.left != null ? (t.left <= 20 ? `Only ${t.left} left` : `${t.left} left`) : "",
          ends ? `Sale ends ${ends.toLocaleDateString("en", { month: "short", day: "numeric" })} ${ends.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}` : "",
        ].filter(Boolean).join(" · ");
        return (
          <Pressable key={t.id} testID={`tier-${t.id}`} disabled={!t.on_sale} onPress={() => onChange(t.id)}
            style={[styles.tier, on && styles.tierOn, !t.on_sale && { opacity: 0.45 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.tierName}>{t.name}</Text>
              {sub ? <Text style={[styles.muted, !t.on_sale && { color: colors.muted }]}>{sub}</Text> : null}
            </View>
            <Text style={[styles.tierPrice, on && { color: colors.brandPrimary }]}>{t.price > 0 ? `$${t.price.toFixed(2)}` : "Free"}</Text>
            {on ? <FeatherIcon name="check-circle" size={18} color={colors.brandPrimary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Discount code box: checks the code with the server and reports the price per ticket. */
export function DiscountCode({ eventId, tierId, qty, password, onChange }: {
  eventId: string; tierId?: string; qty: number; password?: string; onChange: (p: PricePreview | null) => void;
}) {
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<PricePreview | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const apply = async (c = code) => {
    setErr("");
    if (!c.trim()) {
      setApplied(null);
      onChange(null);
      return;
    }
    setBusy(true);
    try {
      const p = await api.eventPrice(eventId, { tier_id: tierId, promo_code: c.trim(), quantity: qty, password });
      setApplied(p);
      onChange(p);
    } catch (e) {
      setApplied(null);
      onChange(null);
      setErr(e instanceof Error ? e.message : "Code not valid");
    } finally {
      setBusy(false);
    }
  };
  // a different ticket type changes the discounted price
  useEffect(() => {
    if (applied) apply(applied.promo_code ?? code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tierId]);
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.codeRow}>
        <TextInput testID="discount-code" value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="Discount code"
          placeholderTextColor={colors.muted} autoCapitalize="characters" style={[styles.input, { flex: 1 }]} />
        <Pressable testID="discount-apply" onPress={() => apply()} style={styles.applyBtn} disabled={busy}>
          <Text style={styles.applyText}>{busy ? "…" : applied ? "Applied" : "Apply"}</Text>
        </Pressable>
      </View>
      {applied?.promo_label ? <Text style={styles.ok}>✓ {applied.promo_label}</Text> : null}
      {err ? <Text style={styles.err}>{err}</Text> : null}
    </View>
  );
}

/** "Send me texts & emails from this venue" — unchecked by default (the guest must opt in). */
export function UpdatesOptIn({ venue, value, onChange }: { venue: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable testID="host-updates" onPress={() => onChange(!value)} style={styles.optRow}>
      <View style={[styles.box, value && styles.boxOn]}>{value ? <FeatherIcon name="check" size={14} color={colors.onBrandPrimary} /> : null}</View>
      <Text style={[styles.muted, { flex: 1 }]}>Send me updates from {venue} by email and text (you can stop anytime)</Text>
    </Pressable>
  );
}

/** Kickback: guests with a ticket share their link and earn credit for every ticket sold through it. */
export function KickbackCard({ ev, hasTicket }: { ev: EventItem; hasTicket: boolean }) {
  const { data } = useQuery({ queryKey: ["kickback", ev.id, hasTicket], queryFn: () => api.myKickback(ev.id), enabled: !!ev.kickback_pct });
  const [note, setNote] = useState("");
  if (!ev.kickback_pct) return null;
  const link = data?.code ? `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/invite/${ev.id}?code=${encodeURIComponent(data.code)}` : "";
  const share = async () => {
    setNote("");
    try {
      if (Platform.OS === "web") {
        await navigator.clipboard.writeText(link);
        setNote("Link copied ✓");
      } else {
        await Share.share(Platform.OS === "ios" ? { url: link, message: `Come to ${ev.title}` } : { message: `Come to ${ev.title} ${link}` });
      }
    } catch {
      setNote(link);
    }
  };
  return (
    <View style={[styles.card, { borderColor: colors.brandPrimary }]} testID="kickback-card">
      <View style={styles.row}>
        <FeatherIcon name="gift" size={18} color={colors.brandPrimary} />
        <Text style={styles.title}>Earn {ev.kickback_pct}% Kickback</Text>
      </View>
      {hasTicket && data?.can_share ? (
        <>
          <Text style={styles.body}>Share your link. You get {ev.kickback_pct}% of every ticket your friends buy through it, as Nocturne credit.</Text>
          <Text style={styles.stat}>{data.tickets_sold} ticket{data.tickets_sold === 1 ? "" : "s"} sold · ${data.earned.toFixed(2)} earned</Text>
          <LuxButton testID="kickback-share" variant="secondary" label={Platform.OS === "web" ? "Copy my link" : "Share my link"} onPress={share} />
          {note ? <Text style={styles.ok} selectable>{note}</Text> : null}
        </>
      ) : (
        <Text style={styles.body}>Get your ticket, then share your link: you earn {ev.kickback_pct}% of every ticket friends buy through it.</Text>
      )}
    </View>
  );
}

/** Group chat for ticket holders and the host. */
export function EventChatButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  return (
    <Pressable testID="event-chat-btn" onPress={() => router.push(`/event-chat/${eventId}`)} style={[styles.card, styles.row]}>
      <FeatherIcon name="message-circle" size={18} color={colors.brandPrimary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Guest chat</Text>
        <Text style={styles.muted}>Talk with the host and others going</Text>
      </View>
      <FeatherIcon name="chevron-right" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  body: { color: colors.onSurfaceSecondary, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.onSurfaceSecondary, fontSize: 12, lineHeight: 17 },
  stat: { color: colors.brandPrimary, fontSize: 14, fontWeight: "800" },
  ok: { color: colors.success, fontSize: 13 },
  err: { color: colors.error, fontSize: 13 },
  input: {
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, paddingVertical: 14, color: colors.onSurface, fontSize: 16,
  },
  tier: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1.5, borderColor: colors.border,
  },
  tierOn: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  tierName: { color: colors.onSurface, fontSize: 15, fontWeight: "800" },
  tierPrice: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  codeRow: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  applyBtn: { paddingHorizontal: spacing.lg, paddingVertical: 14, borderRadius: radius.md, backgroundColor: colors.brandPrimary },
  applyText: { color: colors.onBrandPrimary, fontWeight: "800" },
  optRow: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
});
