import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { saveCsv } from "./share-file";
import { colors, radius, spacing } from "./theme";

const money = (n: number) => `$${n.toFixed(2)}`;
const monthLabel = (m: string) => new Date(`${m}-01T12:00:00Z`).toLocaleDateString("en", { month: "long", year: "numeric" });

/** Promoter payouts: choose weekly / every 2 weeks, see the next payout, month-by-month earnings and recent payouts. */
export function PayoutsCard() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isError, refetch } = useQuery({ queryKey: ["promoter-payouts"], queryFn: api.promoterPayouts });
  const save = useMutation({
    mutationFn: api.setPayoutSchedule,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["promoter-payouts"] }),
  });
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [dlMsg, setDlMsg] = useState("");
  const statement = useMutation({
    mutationFn: async () => saveCsv(await api.statementCsv(year), `nocturne-earnings-${year}.csv`),
    onSuccess: () => setDlMsg(Platform.OS === "web" ? "Statement downloaded." : ""),
    onError: (e: Error) => setDlMsg(e.message),
  });
  if (isError) {
    return (
      <Pressable style={styles.card} onPress={() => refetch()} testID="payouts-error">
        <Text style={styles.muted}>Couldn't load your payouts. Tap to retry.</Text>
      </Pressable>
    );
  }
  if (!data) return <View style={styles.card}><ActivityIndicator color={colors.brandPrimary} /></View>;
  const next = new Date(data.next_payout).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });

  return (
    <View style={styles.card} testID="payouts-card">
      <Text style={styles.title}>Payouts</Text>
      <View style={styles.seg}>
        {(["weekly", "biweekly"] as const).map((s) => (
          <Pressable key={s} testID={`payout-${s}`} onPress={() => save.mutate(s)} style={[styles.segBtn, data.schedule === s && styles.segOn]}>
            <Text style={[styles.segText, data.schedule === s && styles.segTextOn]}>{s === "weekly" ? "Every week" : "Every 2 weeks"}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.muted} testID="payout-next">
        Next payout {next} · {money(data.balance)} in your wallet{data.balance < 3 ? " (min $3)" : ""}
      </Text>
      {!data.bank_connected ? (
        <Pressable testID="payout-connect" onPress={() => router.push("/payout-settings")}>
          <Text style={styles.link}>Connect your bank to turn on automatic payouts →</Text>
        </Pressable>
      ) : null}

      <Text style={styles.sub}>Earnings by month</Text>
      {data.months.length === 0 ? <Text style={styles.muted}>Your monthly history will show here after your first guest.</Text> : null}
      {data.months.map((m) => (
        <View key={m.month} style={styles.month} testID={`payout-month-${m.month}`}>
          <View style={styles.row}>
            <Text style={styles.monthName}>{monthLabel(m.month)}</Text>
            <Text style={styles.total}>{money(m.total)}</Text>
          </View>
          <Text style={styles.muted}>
            Ladies {m.ladies} · {money(m.ladies_earnings)}   Tickets {m.tickets} · {money(m.ticket_earnings)}   Tables {m.tables} · {money(m.table_earnings)}
          </Text>
          <Text style={styles.paid}>Paid out {money(m.paid_out)}</Text>
        </View>
      ))}

      <Text style={styles.sub}>Yearly statement for taxes</Text>
      <View style={styles.seg}>
        {[thisYear, thisYear - 1, thisYear - 2].map((y) => (
          <Pressable key={y} testID={`statement-year-${y}`} onPress={() => { setYear(y); setDlMsg(""); }} style={[styles.segBtn, year === y && styles.segOn]}>
            <Text style={[styles.segText, year === y && styles.segTextOn]}>{y}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable testID="statement-download" disabled={statement.isPending} onPress={() => { setDlMsg(""); statement.mutate(); }} style={styles.dl}>
        {statement.isPending ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={styles.dlText}>Download {year} earnings statement</Text>}
      </Pressable>
      {dlMsg ? <Text style={[styles.muted, statement.isError && { color: colors.error }]} testID="statement-msg">{dlMsg}</Text> : null}

      {data.payouts.length ? <Text style={styles.sub}>Recent payouts</Text> : null}
      {data.payouts.map((p) => (
        <View key={p.id} style={styles.row} testID={`payout-row-${p.id}`}>
          <Text style={styles.muted}>
            {new Date(p.created_at).toLocaleDateString("en", { month: "short", day: "numeric" })} · {p.scheduled ? "Scheduled" : "Manual"}
          </Text>
          <Text style={[styles.status, p.status === "paid" && { color: colors.success }]}>{money(p.net)} · {p.status === "paid" ? "Sent" : "Processing"}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  sub: { color: colors.muted, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", marginTop: spacing.sm },
  seg: { flexDirection: "row", gap: spacing.sm },
  segBtn: { flex: 1, minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  segText: { color: colors.onSurfaceSecondary, fontWeight: "700", fontSize: 13 },
  segTextOn: { color: colors.onBrandPrimary },
  muted: { color: colors.muted, fontSize: 13 },
  link: { color: colors.brandPrimary, fontSize: 13, fontWeight: "700", paddingVertical: spacing.xs },
  month: { gap: 2, paddingVertical: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  monthName: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  total: { color: colors.brandPrimary, fontSize: 15, fontWeight: "800" },
  paid: { color: colors.onSurfaceSecondary, fontSize: 12 },
  dl: { minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  dlText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 14 },
  status: { color: colors.onSurfaceSecondary, fontSize: 13, fontWeight: "700" },
});
