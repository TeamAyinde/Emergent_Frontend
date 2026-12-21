import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";
import { LuxButton } from "./ui";

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const todayIdx = () => (new Date().getDay() + 6) % 7; // JS Sunday=0 → Monday=0

export const fmtTime = (t: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
};
export const fmtDays = (d: number[]) =>
  d.length === 7 ? "Every day" : d.join() === "0,1,2,3,4" ? "Mon–Fri" : d.map((i) => DAYS[i]).join(", ");

/** Venue page: this venue's happy-hour deals (hidden when there are none). */
export function VenueHappyHours({ venueId }: { venueId: string }) {
  const { data } = useQuery({ queryKey: ["venue-happy-hours", venueId], queryFn: () => api.venueHappyHours(venueId) });
  if (!data?.length) return null;
  return (
    <View style={styles.card} testID="venue-happy-hours">
      <Text style={styles.title}>🍹 Happy hours</Text>
      {data.map((h) => (
        <View key={h.id} style={{ gap: 2 }}>
          <Text style={styles.deal}>{h.title}</Text>
          <Text style={styles.muted}>{fmtDays(h.days)} · {fmtTime(h.start)}–{fmtTime(h.end)}{h.details ? ` · ${h.details}` : ""}</Text>
        </View>
      ))}
    </View>
  );
}

/** Owner/admin editor for a venue's happy-hour deals. */
export function HappyHoursEditor({ venueId }: { venueId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["venue-happy-hours", venueId], queryFn: () => api.venueHappyHours(venueId) });
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [start, setStart] = useState("16:00");
  const [end, setEnd] = useState("19:00");
  const inv = () => {
    qc.invalidateQueries({ queryKey: ["venue-happy-hours", venueId] });
    qc.invalidateQueries({ queryKey: ["happy-hours"] });
  };
  const add = useMutation({
    mutationFn: () => api.addHappyHour(venueId, { title: title.trim(), details: details.trim() || undefined, days, start, end }),
    onSuccess: () => { setTitle(""); setDetails(""); inv(); },
  });
  const del = useMutation({ mutationFn: (id: string) => api.deleteHappyHour(venueId, id), onSuccess: inv });
  const toggle = (i: number) => setDays((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i].sort()));
  return (
    <View style={styles.card} testID="happy-hours-editor">
      <Text style={styles.title}>🍹 Happy hours</Text>
      <Text style={styles.muted}>Deals show on your page and in the Happy Hours section on Home.</Text>
      {(data ?? []).map((h) => (
        <View key={h.id} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.deal}>{h.title}</Text>
            <Text style={styles.muted}>{fmtDays(h.days)} · {fmtTime(h.start)}–{fmtTime(h.end)}</Text>
          </View>
          <Pressable onPress={() => del.mutate(h.id)} hitSlop={8} testID={`hh-del-${h.id}`}>
            <FeatherIcon name="trash-2" size={18} color={colors.muted} />
          </Pressable>
        </View>
      ))}
      <TextInput value={title} onChangeText={setTitle} placeholder="Deal (e.g. $6 margaritas, half-price wings)" placeholderTextColor={colors.muted}
        style={styles.input} maxLength={60} testID="hh-title" />
      <TextInput value={details} onChangeText={setDetails} placeholder="Details (optional)" placeholderTextColor={colors.muted}
        style={styles.input} maxLength={300} testID="hh-details" />
      <View style={styles.daysRow}>
        {DAYS.map((d, i) => (
          <Pressable key={d} onPress={() => toggle(i)} style={[styles.day, days.includes(i) && styles.dayOn]} testID={`hh-edit-day-${i}`}>
            <Text style={[styles.dayText, days.includes(i) && { color: colors.onBrandPrimary }]}>{d}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <TextInput value={start} onChangeText={setStart} placeholder="16:00" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1 }]} testID="hh-start" />
        <Text style={styles.muted}>to</Text>
        <TextInput value={end} onChangeText={setEnd} placeholder="19:00" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1 }]} testID="hh-end" />
      </View>
      {add.error ? <Text style={styles.err}>{add.error.message.includes("pattern") ? "Write times like 16:00" : add.error.message}</Text> : null}
      <LuxButton testID="hh-add" label="Add happy hour" loading={add.isPending} disabled={title.trim().length < 2 || !days.length} onPress={() => add.mutate()} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  deal: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  muted: { color: colors.onSurfaceSecondary, fontSize: 13 },
  err: { color: colors.error, fontSize: 13 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12, color: colors.onSurface, fontSize: 15 },
  daysRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  day: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  dayOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  dayText: { color: colors.onSurface, fontSize: 12, fontWeight: "700" },
});
