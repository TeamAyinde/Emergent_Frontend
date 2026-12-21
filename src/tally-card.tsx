import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

/** Promoter: tally of free ladies' guest list, ticket sales and table/bottle clients, with earnings. */
export function TallyCard() {
  const { data } = useQuery({ queryKey: ["promoter-tally"], queryFn: api.promoterTally });
  if (!data) return null;
  const cells = [
    { id: "ladies", label: "Ladies checked in", n: data.ladies_checked_in, amt: data.ladies_earnings },
    { id: "tickets", label: "Tickets sold", n: data.tickets_sold, amt: data.ticket_earnings },
    { id: "tables", label: "Tables & bottles", n: data.tables_booked, amt: data.table_earnings },
  ];
  return (
    <View style={styles.card} testID="tally-card">
      <Text style={styles.title}>Your tally</Text>
      <Text style={styles.sub}>Venues pay you per lady on your free list and 10% of tables/bottles from your guests.</Text>
      <View style={styles.row}>
        {cells.map((c) => (
          <View key={c.id} style={styles.cell} testID={`tally-${c.id}`}>
            <Text style={styles.n}>{c.n}</Text>
            <Text style={styles.sub}>{c.label}</Text>
            <Text style={styles.amt}>${c.amt.toFixed(2)}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.total} testID="tally-total">Total earned: ${data.total.toFixed(2)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  sub: { color: colors.muted, fontSize: 12, textAlign: "center" },
  row: { flexDirection: "row", gap: spacing.sm },
  cell: { flex: 1, alignItems: "center", padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface, gap: 2 },
  n: { color: colors.onSurface, fontSize: 22, fontWeight: "800" },
  amt: { color: colors.brandPrimary, fontSize: 13, fontWeight: "800" },
  total: { color: colors.brandPrimary, fontSize: 15, fontWeight: "800", textAlign: "right" },
});
