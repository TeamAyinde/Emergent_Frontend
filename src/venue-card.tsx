import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import type { Venue } from "./api";
import { FeaturedBadge } from "./featured-badge";
import { LevelBadge } from "./levels";
import { colors, radius, spacing } from "./theme";
import { FadeIn, PressScale } from "@/src/motion";
import { ratingLabel } from "./venue-groups";

/** Venue tile used in section pages (2 per row). */
export function VenueCard({ v, onPress }: { v: Venue; onPress: () => void }) {
  return (
    <FadeIn><PressScale testID={`venue-${v.id}`} onPress={onPress} style={styles.card}>
      <Image source={v.image_url} style={styles.cardImg} contentFit="cover" />
      <LevelBadge level={v.min_level} floating />
      {v.plan_badge ? (
        <View style={styles.planBadge} testID={`venue-plan-badge-${v.id}`}><Text style={styles.planBadgeText}>✦ {v.plan_badge}</Text></View>
      ) : null}
      {v.health_grade === "A" ? (
        <View style={styles.grade} testID={`venue-grade-${v.id}`}><Text style={styles.gradeText}>A</Text></View>
      ) : null}
      {v.featured ? (
        <View style={styles.featuredFloat}>
          <FeaturedBadge testID={`venue-featured-${v.id}`} />
        </View>
      ) : null}
      <View style={styles.cardBody}>
        <View style={styles.rowBetween}>
          <Text style={styles.cat} numberOfLines={1}>{(v.cuisine || v.category).toUpperCase()}</Text>
          <View style={styles.rating} testID={`venue-rating-${v.id}`}>
            <FeatherIcon name="star" size={10} color={colors.brandPrimary} />
            <Text style={styles.ratingText}>
              {ratingLabel(v).replace("★ ", "")}
              {v.guest_rating_count ? ` (${v.guest_rating_count})` : ""}
            </Text>
          </View>
        </View>
        <Text style={styles.name} numberOfLines={1}>{v.name}</Text>
        <Text style={styles.city} numberOfLines={1}>
          {v.verified ? <Text style={styles.verified} testID={`venue-verified-${v.id}`}>✓ Verified · </Text> : null}
          {v.city} · {v.price_range}
        </Text>
      </View>
    </PressScale></FadeIn>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, borderRadius: radius.lg, overflow: "hidden",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  cardImg: { width: "100%", height: 130 },
  planBadge: { position: "absolute", top: 94, right: spacing.sm, backgroundColor: colors.brandPrimary, borderRadius: radius.pill,
    paddingHorizontal: spacing.sm, paddingVertical: 3 },
  planBadgeText: { color: colors.onBrandPrimary, fontSize: 10, fontWeight: "900", letterSpacing: 0.5 },
  grade: { position: "absolute", top: 94, left: spacing.sm, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  gradeText: { color: colors.brandPrimary, fontWeight: "900", fontSize: 14 },
  featuredFloat: { position: "absolute", top: spacing.sm, left: spacing.sm },
  cardBody: { padding: spacing.md, gap: 4 },
  cat: { color: colors.brandPrimary, fontSize: 9, letterSpacing: 1.5, fontWeight: "700" },
  rating: { flexDirection: "row", alignItems: "center", gap: 2 },
  ratingText: { color: colors.onSurface, fontSize: 11, fontWeight: "700" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  city: { color: colors.muted, fontSize: 12 },
  verified: { color: colors.brandPrimary, fontWeight: "800" },
});
