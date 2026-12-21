import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, SecurityRequest } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { FormField } from "@/src/form-field";
import { colors, radius, spacing } from "@/src/theme";
import { startCheckout } from "@/src/payments";
import { LuxButton } from "@/src/ui";

/** Private security: clients request a quote; providers (venue owners) reply with a price; clients accept. */
export default function Security() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { provider } = useLocalSearchParams<{ provider?: string }>();
  const { data: all } = useQuery({ queryKey: ["venues-all"], queryFn: () => api.listVenues() });
  const providers = (all ?? []).filter((v) => v.category === "Private Security");
  const { data: reqs } = useQuery({ queryKey: ["security"], queryFn: api.securityRequests, enabled: !!user });
  const [pid, setPid] = useState<string | undefined>(typeof provider === "string" ? provider : undefined);
  const [f, setF] = useState({ date: "", location: "", guards: "2", hours: "4", notes: "" });
  const [armed, setArmed] = useState(false);
  const [msg, setMsg] = useState("");
  const chosen = pid ?? providers[0]?.id;
  const refresh = () => qc.invalidateQueries({ queryKey: ["security"] });
  const send = useMutation({
    mutationFn: () => {
      const d = new Date(f.date);
      if (isNaN(d.getTime())) throw new Error("Enter the date like 2026-07-04 21:00");
      return api.requestSecurity({ provider_id: chosen!, date: d.toISOString(), location: f.location.trim(), guards: Number(f.guards) || 1,
        hours: Number(f.hours) || 4, armed, notes: f.notes.trim() || undefined });
    },
    onSuccess: () => { setMsg("Request sent — you'll get a quote here and by notification."); setF({ ...f, location: "", notes: "" }); refresh(); },
    onError: (e: Error) => setMsg(e.message),
  });
  const accept = useMutation({ mutationFn: api.acceptSecurity, onSuccess: refresh });
  const set = (k: keyof typeof f) => (t: string) => { setMsg(""); setF((p) => ({ ...p, [k]: t })); };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="security-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Private security</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}>
        <Text style={styles.lead}>Licensed security professionals for your party, venue, event or personal protection. Tell us what you need and get a free quote.</Text>
        <Text style={styles.h2}>What we provide</Text>
        {[
          ["🛡️", "Unarmed guards", "Door and crowd control, guest-list checks, house parties, private events and venues."],
          ["🪪", "Armed guards", "Licensed armed officers for high-value events, cash handling and higher-risk locations."],
          ["🕴️", "Personal protection (bodyguards)", "Close protection for celebrities, executives and VIPs, including concealed-carry (CCW) licensed agents."],
          ["🚘", "VIP escort", "Secure arrivals and departures, convoy and driver coordination, airport and hotel transfers."],
          ["🏢", "Venue & event security", "Teams for clubs, lounges, afterparties, concerts and private villas."],
        ].map(([e, t, d]) => (
          <View key={t} style={styles.item}>
            <Text style={{ fontSize: 24 }}>{e}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{t}</Text>
              <Text style={styles.muted}>{d}</Text>
            </View>
          </View>
        ))}
        <Text style={styles.h2}>How to hire</Text>
        <Text style={styles.muted}>1. Send your request: date, address, how many guards, hours and armed or unarmed.{"\n"}2. We reply with a price. Fees depend on the number of guards, hours, armed or unarmed and the location.{"\n"}3. Pay a 25% deposit to confirm; the balance is due after the job.</Text>
        {!user || !providers.length ? (
          <LuxButton testID="sec-request-concierge" label="Request private security" onPress={() => router.push("/concierge-services?service=security")} />
        ) : null}
        {user && providers.length ? <>
        <Text style={styles.h2}>Request a quote</Text>
        <View style={styles.chips}>
          {providers.map((p) => (
            <Pressable key={p.id} testID={`sec-provider-${p.id}`} onPress={() => setPid(p.id)} style={[styles.chip, chosen === p.id && styles.chipOn]}>
              <Text style={[styles.chipText, chosen === p.id && styles.chipTextOn]}>{p.name}</Text>
            </Pressable>
          ))}
        </View>
        <FormField label="DATE & START TIME" testID="sec-date" value={f.date} onChangeText={set("date")} placeholder="2026-07-04 21:00" />
        <FormField label="LOCATION / ADDRESS" testID="sec-location" value={f.location} onChangeText={set("location")} />
        <View style={styles.row2}>
          <View style={{ flex: 1 }}><FormField label="GUARDS" testID="sec-guards" value={f.guards} onChangeText={set("guards")} keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}><FormField label="HOURS" testID="sec-hours" value={f.hours} onChangeText={set("hours")} keyboardType="number-pad" /></View>
        </View>
        <View style={styles.row2}>
          <Text style={[styles.text, { flex: 1 }]}>Armed guards</Text>
          <Switch testID="sec-armed" value={armed} onValueChange={setArmed} trackColor={{ true: colors.brandPrimary, false: colors.borderStrong }} thumbColor={colors.onSurface} />
        </View>
        <FormField label="NOTES" testID="sec-notes" value={f.notes} onChangeText={set("notes")} multiline placeholder="Event type, guest count, dress code…" />
        <LuxButton testID="sec-submit" label="Request a quote" onPress={() => send.mutate()} loading={send.isPending}
          disabled={!chosen || f.location.trim().length < 3 || !f.date} />
        {msg ? <Text style={[styles.muted, send.isError && { color: colors.error }]} testID="sec-msg">{msg}</Text> : null}
        </> : null}

        {(reqs ?? []).map((r) => <RequestRow key={r.id} r={r} mine={r.user_id === user?.id} onAccept={() => accept.mutate(r.id)} onDone={refresh} />)}
      </ScrollView>
    </View>
  );
}

function RequestRow({ r, mine, onAccept, onDone }: { r: SecurityRequest; mine: boolean; onAccept: () => void; onDone: () => void }) {
  const router = useRouter();
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [payErr, setPayErr] = useState("");
  const quote = useMutation({ mutationFn: () => api.quoteSecurity(r.id, Number(price), note.trim() || undefined), onSuccess: onDone });
  const done = useMutation({ mutationFn: () => api.completeSecurity(r.id), onSuccess: onDone });
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const review = useMutation({ mutationFn: () => api.reviewSecurity(r.id, stars, comment.trim() || undefined), onSuccess: onDone });
  const pay = useMutation({
    mutationFn: () => startCheckout({ kind: "security", request_id: r.id }, router),
    onError: (e: Error) => setPayErr(e.message),
  });
  const deposit = r.quote ? Math.max(0.5, Math.round(r.quote.price * 25) / 100) : 0;
  const balance = r.quote ? Math.max(0.5, Math.round((r.quote.price - (r.deposit?.amount ?? 0)) * 100) / 100) : 0;
  return (
    <View style={styles.card} testID={`sec-req-${r.id}`}>
      <Text style={styles.text}>{mine ? r.provider_name : `${r.user_name} · ${r.user_email}${r.user_phone ? ` · ${r.user_phone}` : ""}`}</Text>
      <Text style={styles.muted}>{new Date(r.date).toLocaleString()} · {r.location} · {r.guards} {r.armed ? "armed" : "unarmed"} · {r.hours}h</Text>
      {r.notes ? <Text style={styles.muted}>{r.notes}</Text> : null}
      <Text style={styles.status}>{(r.status === "completed" ? "job done · balance due" : r.status === "paid" ? "paid in full" : r.status.replace("_", " ")).toUpperCase()}{r.quote ? ` · $${r.quote.price.toFixed(2)}` : ""}</Text>
      {r.quote?.message ? <Text style={styles.muted}>“{r.quote.message}”</Text> : null}
      {r.deposit ? <Text style={styles.muted}>Deposit paid: ${r.deposit.amount.toFixed(2)}</Text> : null}
      {r.balance ? <Text style={styles.muted}>Balance paid: ${r.balance.amount.toFixed(2)} · fully paid</Text> : null}
      {r.review ? (
        <Text style={styles.muted} testID={`sec-review-${r.id}`}>{"★".repeat(r.review.stars)}{"☆".repeat(5 - r.review.stars)}{r.review.comment ? ` “${r.review.comment}”` : ""}</Text>
      ) : null}
      {mine && r.status === "paid" && !r.review ? (
        <>
          <Text style={styles.text}>How was {r.provider_name}?</Text>
          <View style={styles.row2}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} testID={`sec-star-${r.id}-${n}`} onPress={() => setStars(n)} hitSlop={6} style={styles.star}>
                <Text style={[styles.starText, n <= stars && { color: colors.brandPrimary }]}>★</Text>
              </Pressable>
            ))}
          </View>
          <FormField label="REVIEW (OPTIONAL)" testID={`sec-review-text-${r.id}`} value={comment} onChangeText={setComment} multiline maxLength={500} />
          <LuxButton testID={`sec-review-submit-${r.id}`} label="Post review" onPress={() => review.mutate()} disabled={!stars} loading={review.isPending} />
          {review.error ? <Text style={[styles.muted, { color: colors.error }]}>{review.error.message}</Text> : null}
        </>
      ) : null}
      {!mine && r.status === "deposit_paid" ? (
        <LuxButton testID={`sec-done-${r.id}`} label="Mark job done" onPress={() => done.mutate()} loading={done.isPending} />
      ) : null}
      {mine && r.status === "deposit_paid" ? <Text style={styles.muted}>{"You'll pay the remaining balance here once the provider marks the job done."}</Text> : null}
      {mine && r.status === "completed" ? (
        <>
          <Text style={styles.muted}>The job is done. Pay the remaining balance to settle up.</Text>
          <LuxButton testID={`sec-balance-${r.id}`} label={`Pay balance $${balance.toFixed(2)}`} onPress={() => pay.mutate()} loading={pay.isPending} />
          {payErr ? <Text style={[styles.muted, { color: colors.error }]}>{payErr}</Text> : null}
        </>
      ) : null}
      {mine && r.status === "quoted" ? <LuxButton testID={`sec-accept-${r.id}`} label="Accept quote" onPress={onAccept} /> : null}
      {mine && r.status === "accepted" ? (
        <>
          <Text style={styles.muted}>Lock in your guards with a 25% deposit. The rest is settled with the provider.</Text>
          <LuxButton testID={`sec-pay-${r.id}`} label={`Pay deposit $${deposit.toFixed(2)}`} onPress={() => pay.mutate()} loading={pay.isPending} />
          {payErr ? <Text style={[styles.muted, { color: colors.error }]}>{payErr}</Text> : null}
        </>
      ) : null}
      {!mine && r.status === "requested" ? (
        <>
          <FormField label="YOUR PRICE (USD)" testID={`sec-price-${r.id}`} value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
          <FormField label="MESSAGE TO CLIENT (OPTIONAL)" testID={`sec-note-${r.id}`} value={note} onChangeText={setNote} multiline maxLength={800}
            placeholder="What's included, arrival time, uniform…" />
          <LuxButton testID={`sec-quote-${r.id}`} label="Send quote" onPress={() => quote.mutate()} disabled={!(Number(price) > 0)} loading={quote.isPending} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { color: colors.onSurfaceSecondary, fontSize: 15, lineHeight: 22 },
  h2: { color: colors.onSurface, fontSize: 18, fontWeight: "800", marginTop: spacing.sm },
  item: { flexDirection: "row", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  itemTitle: { color: colors.onSurface, fontSize: 15, fontWeight: "800" },
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  muted: { color: colors.muted, fontSize: 13 },
  text: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, height: 44, borderRadius: radius.pill, justifyContent: "center", borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  chipText: { color: colors.muted, fontWeight: "700", fontSize: 13 },
  chipTextOn: { color: colors.brandPrimary },
  row2: { flexDirection: "row", gap: spacing.md, alignItems: "flex-end" },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs, borderWidth: 1, borderColor: colors.border },
  status: { color: colors.brandPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 1 },
  star: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  starText: { color: colors.borderStrong, fontSize: 30 },
});
