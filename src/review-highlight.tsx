import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

const RECENT_DAYS = 120;

/** Top of a venue page: the best recent written review (4★+), so new guests trust the spot. */
export function ReviewHighlight({ venueId, security }: { venueId: string; security: boolean }) {
  const { data: guest } = useQuery({ queryKey: ["guest-reviews", venueId], queryFn: () => api.guestReviews(venueId), enabled: !security });
  const { data: prov } = useQuery({ queryKey: ["provider-reviews", venueId], queryFn: () => api.providerReviews(venueId), enabled: security });
  const since = Date.now() - RECENT_DAYS * 86400000;
  const pool = security
    ? (prov?.reviews ?? []).map((r) => ({ id: r.id, stars: r.stars, comment: r.comment, name: r.name, at: r.created_at, ctx: "" }))
    : (guest?.reviews ?? []).map((r) => ({ id: r.id, stars: r.rating, comment: r.comment, name: r.name, at: r.created_at, ctx: r.event_title }));
  const best = pool
    .filter((r) => r.stars >= 4 && (r.comment ?? "").trim().length >= 8 && new Date(r.at).getTime() >= since)
    .sort((a, b) => b.stars - a.stars || new Date(b.at).getTime() - new Date(a.at).getTime())[0];
  if (!best) return null;
  const count = security ? prov?.count ?? 0 : guest?.count ?? 0;
  const avg = security ? prov?.average : guest?.average;

  return (
    <View style={styles.card} testID="review-highlight">
      <View style={styles.head}>
        <FeatherIcon name="message-circle" size={16} color={colors.brandPrimary} />
        <Text style={styles.label}>WHAT {security ? "CLIENTS" : "GUESTS"} SAY</Text>
        {avg != null ? <Text style={styles.avg}>★ {avg.toFixed(1)} · {count}</Text> : null}
      </View>
      <Text style={styles.stars}>{"★".repeat(best.stars)}</Text>
      <Text style={styles.quote} numberOfLines={4} testID="review-highlight-text">“{best.comment}”</Text>
      <Text style={styles.muted}>
        {best.name}{best.ctx ? ` · ${best.ctx}` : ""} · {new Date(best.at).toLocaleDateString("en", { month: "short", day: "numeric" })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs, borderWidth: 1, borderColor: colors.brandPrimary },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  label: { color: colors.brandPrimary, fontSize: 11, fontWeight: "800", letterSpacing: 1, flex: 1 },
  avg: { color: colors.onSurface, fontSize: 13, fontWeight: "800" },
  stars: { color: colors.brandPrimary, fontSize: 16, letterSpacing: 1 },
  quote: { color: colors.onSurface, fontSize: 16, lineHeight: 22, fontStyle: "italic" },
  muted: { color: colors.muted, fontSize: 12 },
});
