import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, ConciergeService } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { FormField } from "@/src/form-field";
import { colors, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const SERVICES: { key: ConciergeService; emoji: string; title: string; text: string }[] = [
  { key: "personal", emoji: "🛎️", title: "Your own concierge", text: "A dedicated lifestyle manager for the night, the weekend or a whole trip." },
  { key: "reservations", emoji: "🍾", title: "Reservations", text: "Hard-to-get restaurant tables, club tables and bottle service, guest lists." },
  { key: "private_chef", emoji: "👨‍🍳", title: "Private chef", text: "A chef at your home, villa or yacht: dinners, brunches and parties." },
  { key: "security", emoji: "🛡️", title: "Private security", text: "Licensed guards and personal protection for parties, venues and VIPs." },
  { key: "transport", emoji: "✈️", title: "Chauffeurs, jets & yachts", text: "Black cars, limos, party buses, private jets, helicopters and yachts." },
  { key: "event", emoji: "🥂", title: "Parties & special events", text: "Birthdays, afterparties and private events: venue, DJ, bottles, decor and security." },
];

/** Public page: what the concierge does + a request form (works signed out; members also get the reply in their chat). */
export default function ConciergeServices() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ service?: string }>();
  const [service, setService] = useState<ConciergeService>(
    (SERVICES.find((x) => x.key === params.service)?.key ?? "personal") as ConciergeService);
  const [f, setF] = useState({ name: user?.full_name ?? "", phone: user?.phone ?? "", email: user?.email ?? "", city: "", date: "", guests: "", details: "" });
  const set = (k: keyof typeof f) => (t: string) => setF((p) => ({ ...p, [k]: t }));
  const send = useMutation({
    mutationFn: () => api.requestConcierge({
      service, name: f.name.trim(), phone: f.phone.trim() || undefined, email: f.email.trim() || undefined, city: f.city.trim() || undefined,
      date: f.date.trim() || undefined, guests: f.guests ? parseInt(f.guests, 10) : undefined, details: f.details.trim(),
    }),
  });
  const ready = f.name.trim() && (f.phone.trim() || f.email.trim()) && f.details.trim().length >= 5;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="cs-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>💬 Concierge</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing["3xl"] }}>
        <Text style={styles.lead}>Tell us what you need and our team arranges it: reservations, a private chef, security, transport or a whole night planned.</Text>
        {user ? (
          <Pressable testID="cs-chat" onPress={() => router.push("/concierge")} style={styles.chatRow}>
            <Text style={{ fontSize: 22 }}>💬</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.itemTitle, { color: colors.onBrandPrimary }]}>Chat with your concierge</Text>
              <Text style={[styles.itemText, { color: colors.onBrandPrimary }]}>Members can message the team any time.</Text>
            </View>
            <FeatherIcon name="chevron-right" size={18} color={colors.onBrandPrimary} />
          </Pressable>
        ) : null}

        <Text style={styles.h2}>What can we do for you?</Text>
        <View style={styles.grid}>
          {SERVICES.map((s) => (
            <Pressable key={s.key} testID={`cs-service-${s.key}`} onPress={() => setService(s.key)} style={[styles.svc, service === s.key && styles.svcOn]}>
              <Text style={styles.emoji}>{s.emoji}</Text>
              <Text style={styles.itemTitle}>{s.title}</Text>
              <Text style={styles.itemText}>{s.text}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.note}>
          <Text style={styles.itemTitle}>Fees</Text>
          <Text style={styles.itemText}>Every request is different, so we quote each one. You&apos;ll get the price before anything is booked, with no obligation.</Text>
        </View>

        <Text style={styles.h2}>Request</Text>
        {send.isSuccess ? (
          <View style={styles.done} testID="cs-done">
            <Text style={styles.h2}>Request received ✓</Text>
            <Text style={styles.itemText}>
              {user ? "Your concierge will reply in your chat with options and a quote." : "Our team will contact you shortly by phone or email with options and a quote."}
            </Text>
            {user ? <LuxButton label="Open my concierge chat" onPress={() => router.push("/concierge")} /> : (
              <LuxButton variant="secondary" label="Create a free account" onPress={() => router.push("/(auth)/sign-up")} />
            )}
          </View>
        ) : (
          <View style={{ gap: spacing.md }}>
            <FormField label="YOUR NAME" testID="cs-name" value={f.name} onChangeText={set("name")} />
            <View style={styles.row2}>
              <View style={{ flex: 1 }}><FormField label="PHONE" testID="cs-phone" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" /></View>
              <View style={{ flex: 1 }}><FormField label="EMAIL" testID="cs-email" value={f.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" /></View>
            </View>
            <View style={styles.row2}>
              <View style={{ flex: 1.4 }}><FormField label="DATE & TIME" testID="cs-date" value={f.date} onChangeText={set("date")} placeholder="Sat Jan 10, 9 PM" /></View>
              <View style={{ flex: 1 }}><FormField label="GUESTS" testID="cs-guests" value={f.guests} onChangeText={(t) => set("guests")(t.replace(/\D/g, ""))} keyboardType="number-pad" /></View>
            </View>
            <FormField label="CITY" testID="cs-city" value={f.city} onChangeText={set("city")} placeholder="Los Angeles" />
            <FormField label="WHAT DO YOU NEED?" testID="cs-details" value={f.details} onChangeText={set("details")} multiline
              placeholder="e.g. Private chef for 8 at our villa, Italian menu, wine pairing" />
            {send.error ? <Text style={styles.err}>{send.error.message}</Text> : null}
            <LuxButton testID="cs-submit" label="Send request" loading={send.isPending} disabled={!ready} onPress={() => send.mutate()} />
            <Text style={styles.small}>We use your contact details only to answer this request.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { color: colors.onSurface, fontSize: 20, fontWeight: "800" },
  lead: { color: colors.onSurfaceSecondary, fontSize: 15, lineHeight: 22 },
  h2: { color: colors.onSurface, fontSize: 19, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  svc: { width: "48.5%", flexGrow: 1, gap: 4, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1.5, borderColor: colors.border },
  svcOn: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  emoji: { fontSize: 26 },
  itemTitle: { color: colors.onSurface, fontSize: 15, fontWeight: "800" },
  itemText: { color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 18 },
  note: { gap: 4, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  chatRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.brandPrimary },
  row2: { flexDirection: "row", gap: spacing.sm },
  done: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.brandPrimary },
  err: { color: colors.error, fontSize: 13 },
  small: { color: colors.muted, fontSize: 12 },
});
