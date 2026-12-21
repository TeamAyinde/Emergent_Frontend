import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { ReplyBox } from "./reply-box";
import { colors, radius, spacing } from "./theme";

const stars = (n: number) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));

/** Client reviews shown on a Private Security provider's page. */
export function ProviderReviews({ venueId, isOwner }: { venueId: string; isOwner: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["provider-reviews", venueId], queryFn: () => api.providerReviews(venueId) });
  if (!data) return null;
  return (
    <View style={styles.card} testID="provider-reviews">
      <Text style={styles.title}>Client reviews</Text>
      {data.count ? (
        <Text style={styles.avg} testID="provider-rating">{stars(data.average ?? 0)}  {data.average?.toFixed(1)} · {data.count} review{data.count === 1 ? "" : "s"}</Text>
      ) : (
        <Text style={styles.muted}>No reviews yet. Clients can rate after their job is paid.</Text>
      )}
      {data.reviews.map((r) => (
        <View key={r.id} style={styles.row} testID={`review-${r.id}`}>
          <Text style={styles.stars}>{stars(r.stars)}</Text>
          {r.comment ? <Text style={styles.text}>“{r.comment}”</Text> : null}
          <Text style={styles.muted}>{r.name} · {new Date(r.created_at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}</Text>
          <ReplyBox testID={`review-reply-${r.id}`} reply={r.reply} canReply={isOwner} onSave={(t) => api.replySecurityReview(r.id, t)}
            onSaved={() => qc.invalidateQueries({ queryKey: ["provider-reviews", venueId] })} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  avg: { color: colors.brandPrimary, fontSize: 15, fontWeight: "800" },
  row: { gap: 2, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider },
  stars: { color: colors.brandPrimary, fontSize: 14 },
  text: { color: colors.onSurface, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 13 },
});
