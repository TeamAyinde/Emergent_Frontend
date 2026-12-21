import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { ReplyBox } from "./reply-box";
import { colors, radius, spacing } from "./theme";

const stars = (n: number) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));

/** Venue page: what guests said after their night, with the owner's public replies. */
export function GuestReviews({ venueId, isOwner }: { venueId: string; isOwner: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["guest-reviews", venueId], queryFn: () => api.guestReviews(venueId) });
  if (!data || (!data.count && !isOwner)) return null;
  const refresh = () => qc.invalidateQueries({ queryKey: ["guest-reviews", venueId] });
  return (
    <View style={styles.card} testID="guest-reviews">
      <Text style={styles.title}>Guest reviews</Text>
      {data.count ? (
        <Text style={styles.avg}>{stars(data.average ?? 0)}  {data.average?.toFixed(1)} · {data.count} review{data.count === 1 ? "" : "s"}</Text>
      ) : (
        <Text style={styles.muted}>Guests rate their night the morning after. Reviews will show here.</Text>
      )}
      {data.reviews.map((r) => (
        <View key={r.id} style={styles.row} testID={`guest-review-${r.id}`}>
          <Text style={styles.stars}>{stars(r.rating)}</Text>
          {r.comment ? <Text style={styles.text}>“{r.comment}”</Text> : null}
          <Text style={styles.muted}>{r.name} · {r.event_title} · {new Date(r.created_at).toLocaleDateString("en", { month: "short", day: "numeric" })}</Text>
          <ReplyBox testID={`guest-review-reply-${r.id}`} reply={r.reply} canReply={isOwner} onSave={(t) => api.replyFeedback(r.id, t)} onSaved={refresh} />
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
