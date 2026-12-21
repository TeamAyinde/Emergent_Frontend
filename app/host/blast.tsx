import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

/** Message everyone who came to your venue's past events (push to all, email to those who opted in). */
export default function HostBlast() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { data: venues } = useQuery({ queryKey: ["host-venues"], queryFn: () => api.hostVenues() });
  const { data: events } = useQuery({ queryKey: ["host-events"], queryFn: () => api.hostEvents() });
  const [venueId, setVenueId] = useState<string>("");
  const [eventId, setEventId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!venueId && venues?.length) setVenueId(venues[0].id);
  }, [venues, venueId]);
  const venue = venues?.find((v) => v.id === venueId);
  const { data: aud, isLoading } = useQuery({
    queryKey: ["blast-audience", venueId], queryFn: () => api.blastAudience(venueId), enabled: !!venueId,
  });
  const upcoming = (events ?? []).filter((e) => new Date(e.date) > new Date() && e.venue_name === venue?.name);
  const send = useMutation({
    mutationFn: () => api.sendBlast({ venue_id: venueId, title: title.trim(), message: message.trim(), event_id: eventId || undefined }),
    onSuccess: (a) => {
      qc.setQueryData(["blast-audience", venueId], a);
      setTitle("");
      setMessage("");
    },
  });
  const wait = aud?.next_allowed_at ? new Date(aud.next_allowed_at) : null;
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="blast-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Message past guests</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["3xl"] }} keyboardShouldPersistTaps="handled">
        {!venues ? <ActivityIndicator color={colors.brandPrimary} /> : !venues.length ? (
          <Text style={styles.muted}>Add a venue first — blasts go to people who came to your events.</Text>
        ) : (
          <>
            {venues.length > 1 ? (
              <View style={styles.wrap}>
                {venues.map((v) => (
                  <Pressable key={v.id} onPress={() => { setVenueId(v.id); setEventId(""); }} style={[styles.chip, v.id === venueId && styles.chipOn]}>
                    <Text style={[styles.chipText, v.id === venueId && styles.chipTextOn]}>{v.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={styles.kpis}>
              <Kpi label="Get a push" value={isLoading ? "…" : String(aud?.people ?? 0)} />
              <Kpi label="Also by email" value={isLoading ? "…" : String(aud?.email_opt_in ?? 0)} />
              <Kpi label="SMS opt-ins" value={isLoading ? "…" : String(aud?.sms_opt_in ?? 0)} />
            </View>
            <Text style={styles.help}>
              Goes to everyone who had a ticket to {venue?.name ?? "your venue"}'s past events. Guests who ticked “send me updates” at checkout
              also get it by email. Text messages are coming soon; we're already collecting opt-ins.
            </Text>
            <TextInput value={title} onChangeText={setTitle} maxLength={60} placeholder="Headline (e.g. This Saturday: Black & Gold)"
              placeholderTextColor={colors.muted} style={styles.input} testID="blast-title" />
            <TextInput value={message} onChangeText={setMessage} maxLength={300} multiline placeholder="Your message (300 characters)"
              placeholderTextColor={colors.muted} style={[styles.input, { minHeight: 110, textAlignVertical: "top" }]} testID="blast-message" />
            <Text style={styles.muted}>{message.length}/300</Text>
            {upcoming.length ? (
              <>
                <Text style={styles.label}>Link to an event (optional)</Text>
                <View style={styles.wrap}>
                  {upcoming.slice(0, 8).map((e) => (
                    <Pressable key={e.id} onPress={() => setEventId(eventId === e.id ? "" : e.id)} style={[styles.chip, eventId === e.id && styles.chipOn]}>
                      <Text style={[styles.chipText, eventId === e.id && styles.chipTextOn]} numberOfLines={1}>
                        {e.title} · {new Date(e.date).toLocaleDateString("en", { month: "short", day: "numeric" })}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            {send.error ? <Text style={styles.err}>{send.error.message}</Text> : null}
            {send.data ? <Text style={styles.ok}>Sent to {send.data.people} guests ✓</Text> : null}
            <LuxButton testID="blast-send" label={wait ? `Next blast after ${wait.toLocaleString("en", { weekday: "short", hour: "numeric", minute: "2-digit" })}` : "Send blast"}
              disabled={!!wait || !title.trim() || !message.trim()} loading={send.isPending} onPress={() => send.mutate()} />
            <Text style={styles.muted}>One blast every 12 hours per venue, so guests don't tune out.</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, maxWidth: "100%" },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurface, fontSize: 13, fontWeight: "700" },
  chipTextOn: { color: colors.onBrandPrimary },
  kpis: { flexDirection: "row", gap: spacing.sm },
  kpi: { flex: 1, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  kpiValue: { color: colors.brandPrimary, fontSize: 22, fontWeight: "800" },
  help: { color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 19 },
  label: { color: colors.onSurface, fontSize: 14, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 12 },
  ok: { color: colors.success, fontSize: 13 },
  err: { color: colors.error, fontSize: 13 },
  input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 14, color: colors.onSurface, fontSize: 15 },
});
