import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

const WEEKS = [4, 6, 8];

/** Host event screen: post this party every week (same weekday & time) for the next 4–8 weeks. */
export function RepeatCard({ eventId, weekday }: { eventId: string; weekday: string }) {
  const qc = useQueryClient();
  const [weeks, setWeeks] = useState(4);
  const [msg, setMsg] = useState("");
  const repeat = useMutation({
    mutationFn: () => api.repeatEvent(eventId, weeks),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["host-events"] });
      qc.invalidateQueries({ queryKey: ["events"] });
      setMsg(r.created ? `Posted ${r.created} more ${weekday}${r.created === 1 ? "" : "s"} ✓${r.skipped ? ` (${r.skipped} already posted)` : ""}`
        : "Those weeks are already posted.");
    },
    onError: (e: Error) => setMsg(e.message),
  });

  return (
    <View style={styles.card} testID="repeat-card">
      <Text style={styles.title}>Repeat every {weekday}</Text>
      <Text style={styles.muted}>Same time, price, cover and tables. Each week gets its own tickets and guest list.</Text>
      <View style={styles.row}>
        {WEEKS.map((w) => (
          <Pressable key={w} testID={`repeat-${w}`} onPress={() => { setWeeks(w); setMsg(""); }} style={[styles.chip, weeks === w && styles.chipOn]}>
            <Text style={[styles.chipText, weeks === w && styles.chipTextOn]}>{w} weeks</Text>
          </Pressable>
        ))}
      </View>
      <Pressable testID="repeat-submit" disabled={repeat.isPending} onPress={() => repeat.mutate()} style={styles.btn}>
        {repeat.isPending ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={styles.btnText}>Post the next {weeks} weeks</Text>}
      </Pressable>
      {msg ? <Text style={[styles.muted, repeat.isError && { color: colors.error }]} testID="repeat-msg">{msg}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: "row", gap: spacing.sm },
  chip: { flex: 1, minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontWeight: "700", fontSize: 13 },
  chipTextOn: { color: colors.onBrandPrimary },
  btn: { minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 14 },
});
