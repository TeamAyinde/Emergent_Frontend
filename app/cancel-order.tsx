import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, OrderKind } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const KINDS: OrderKind[] = ["ticket", "table", "reservation"];

/** Cancel a ticket, table or reservation under the venue's own refund rule (also opened from the receipt email). */
export default function CancelOrder() {
  const { kind, id } = useLocalSearchParams<{ kind: OrderKind; id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { refresh } = useAuth();
  const [sure, setSure] = useState(false);
  const valid = KINDS.includes(kind) && !!id;
  const { data: q, isLoading, error } = useQuery({
    queryKey: ["cancel-quote", kind, id],
    queryFn: () => api.cancelQuote(kind, id),
    enabled: valid,
  });
  const cancel = useMutation({
    mutationFn: () => api.cancelOrder(kind, id),
    onSuccess: () => {
      qc.invalidateQueries();
      refresh();
    },
  });

  const money = (r: { refund_amount: number; credit_back: number }) => {
    const parts = [];
    if (r.refund_amount > 0) parts.push(`$${r.refund_amount.toFixed(2)} back to your card`);
    if (r.credit_back > 0) parts.push(`$${r.credit_back.toFixed(2)} back as Nocturne credit`);
    return parts.length ? `You'll get ${parts.join(" and ")}.` : "No refund applies any more, but your spot will be freed for someone else.";
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.header}>
        <Pressable testID="cancel-order-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Cancel order</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing["2xl"] }}>
        {!valid ? <Text style={styles.muted}>This link isn't complete.</Text> : null}
        {isLoading ? <ActivityIndicator color={colors.brandPrimary} /> : null}
        {error ? <Text style={styles.error}>{error instanceof Error ? error.message : "Couldn't load this order"}</Text> : null}
        {cancel.data ? (
          <View style={styles.card} testID="cancel-done">
            <FeatherIcon name="check-circle" size={28} color={colors.success} />
            <Text style={styles.title}>Order cancelled</Text>
            <Text style={styles.body}>{cancel.data.title}</Text>
            <Text style={styles.body}>
              {cancel.data.refund_amount > 0 ? `$${cancel.data.refund_amount.toFixed(2)} is on its way back to your card (5–10 days). ` : ""}
              {cancel.data.credit_back > 0 ? `$${cancel.data.credit_back.toFixed(2)} is back in your credit.` : ""}
            </Text>
            <LuxButton testID="cancel-done-btn" label="Done" onPress={() => router.replace("/(tabs)/profile")} />
          </View>
        ) : q ? (
          <View style={styles.card} testID="cancel-quote">
            <Text style={styles.title}>{q.title}</Text>
            <Text style={styles.muted}>{new Date(q.when).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</Text>
            <View style={styles.policy}>
              <FeatherIcon name="info" size={16} color={colors.brandPrimary} />
              <Text style={[styles.body, { flex: 1 }]}>{q.policy}</Text>
            </View>
            {q.can_cancel ? (
              <>
                <Text style={styles.body} testID="cancel-outcome">{money(q)}</Text>
                {cancel.error ? <Text style={styles.error}>{cancel.error instanceof Error ? cancel.error.message : "Couldn't cancel"}</Text> : null}
                <LuxButton
                  testID="cancel-confirm-btn"
                  variant={sure ? "danger" : "secondary"}
                  label={cancel.isPending ? "Cancelling…" : sure ? "Tap again to cancel for good" : "Cancel this order"}
                  loading={cancel.isPending}
                  onPress={() => (sure ? cancel.mutate() : setSure(true))}
                />
                <Text style={styles.muted}>Nothing changes until you confirm.</Text>
              </>
            ) : (
              <Text style={styles.body} testID="cancel-reason">{q.reason}</Text>
            )}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "700" },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center",
  },
  card: {
    gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  title: { color: colors.onSurface, fontSize: 18, fontWeight: "800" },
  body: { color: colors.onSurfaceSecondary, fontSize: 15, lineHeight: 21 },
  muted: { color: colors.muted, fontSize: 13 },
  error: { color: colors.error },
  policy: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
});
