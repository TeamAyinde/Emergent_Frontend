import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { LinkQrButton } from "./link-qr";
import { colors, radius, spacing } from "./theme";

/** Promote tab: opens of each shared link vs. people who bought. */
export function LinkStatsCard() {
  const { data } = useQuery({ queryKey: ["link-stats"], queryFn: api.linkStats });
  if (!data) return null;
  return (
    <View style={styles.card} testID="link-stats">
      <Text style={styles.title}>Your link stats</Text>
      <View style={styles.totals}>
        <View style={styles.stat}><Text style={styles.big} testID="link-opens">{data.total_opens}</Text><Text style={styles.muted}>link opens</Text></View>
        <View style={styles.stat}><Text style={styles.big} testID="link-buyers">{data.total_buyers}</Text><Text style={styles.muted}>bought</Text></View>
        <View style={styles.stat}>
          <Text style={styles.big}>{data.total_opens ? `${Math.round((data.total_buyers * 100) / data.total_opens)}%` : "–"}</Text>
          <Text style={styles.muted}>conversion</Text>
        </View>
      </View>
      {data.events.length === 0 ? <Text style={styles.muted}>Share an event with your code to start tracking opens and sales.</Text> : null}
      {data.events.map((e) => (
        <View key={e.event_id} style={styles.row} testID={`link-row-${e.event_id}`}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{e.title}</Text>
            <Text style={styles.muted}>
              {e.opens} open{e.opens === 1 ? "" : "s"} · {e.buyers} bought ({e.tickets} tickets){e.conversion != null ? ` · ${e.conversion}%` : ""}
            </Text>
          </View>
          <Text style={styles.earn}>${e.earnings.toFixed(2)}</Text>
          {data.code ? <LinkQrButton eventId={e.event_id} title={e.title} code={data.code} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  totals: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, alignItems: "center", padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface },
  big: { color: colors.brandPrimary, fontSize: 22, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider },
  name: { color: colors.onSurface, fontSize: 14, fontWeight: "700" },
  earn: { color: colors.success, fontSize: 14, fontWeight: "800" },
});
