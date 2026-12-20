import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, Venue, VenueGroup } from "@/src/api";
import { ratingLabel, VENUE_GROUPS } from "@/src/venue-groups";
import { colors, radius, spacing } from "@/src/theme";
import { LuxeList, JournalList } from "@/src/explore-lists";
import { LevelBadge } from "@/src/levels";
import { FeaturedBadge } from "@/src/featured-badge";

export default function Venues() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"venues" | "luxe" | "journal">("venues");
  const [section, setSection] = useState<"" | "restaurants">("");
  const [group, setGroup] = useState<"" | VenueGroup>("");
  const [bookable, setBookable] = useState(false); // only venues that take bookings in the app
  // home-screen shortcuts open a specific board (Restaurants or Luxe)
  const params = useLocalSearchParams<{ tab?: string; section?: string; group?: string; t?: string }>();
  useEffect(() => {
    if (params.tab === "luxe") setTab("luxe");
    if (params.section === "restaurants") {
      setTab("venues");
      setGroup("");
      setSection("restaurants");
    }
    const g = VENUE_GROUPS.find((x) => x.key === params.group);
    if (g) {
      setTab("venues");
      setSection("");
      setGroup(g.key);
    }
  }, [params.tab, params.section, params.group, params.t]);
  const { data, isLoading } = useQuery({
    queryKey: ["venues", q, section, group, bookable],
    queryFn: () => api.listVenues(q || undefined, section || undefined, group || undefined, bookable),
  });
  const pick = (k: string) => {
    if (k === "a-grade") {
      setGroup("");
      setSection("restaurants");
    } else {
      setSection("");
      setGroup(k as "" | VenueGroup);
    }
  };
  const chipOn = (k: string) => (k === "a-grade" ? section === "restaurants" : !section && group === k);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={styles.title}>Explore</Text>
          <Pressable testID="explore-search-btn" onPress={() => router.push("/search")} style={styles.whereBtn}>
            <FeatherIcon name="map-pin" color={colors.brandPrimary} size={14} />
            <Text style={styles.whereText}>ZIP, city, state or country</Text>
          </Pressable>
        </View>
        <View style={styles.segment}>
          {(["venues", "luxe", "journal"] as const).map((t) => (
            <Pressable
              key={t}
              testID={`explore-tab-${t}`}
              onPress={() => setTab(t)}
              style={[styles.segBtn, tab === t && styles.segBtnOn]}
            >
              <Text style={[styles.segText, tab === t && styles.segTextOn]}>
                {t === "venues" ? "Venues" : t === "luxe" ? "Luxe Services" : "Journal"}
              </Text>
            </Pressable>
          ))}
        </View>
        {tab === "venues" ? (
        <View style={styles.search}>
          <FeatherIcon name="search" color={colors.muted} size={16} />
          <TextInput
            testID="venue-search"
            placeholder="Search venues"
            placeholderTextColor={colors.muted}
            value={q}
            onChangeText={setQ}
            style={styles.searchInput}
          />
        </View>
        ) : null}
        {tab === "venues" ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sectionRow}>
            <Pressable testID="venue-bookable-chip" onPress={() => setBookable((b) => !b)} style={[styles.secChip, bookable && styles.segBtnOn]}>
              <Text style={[styles.segText, bookable && styles.segTextOn]}>✓ Bookable now</Text>
            </Pressable>
            {[["", "All"], ...VENUE_GROUPS.map((g) => [g.key, g.title]), ["a-grade", "🍽 A-grade"]].map(([k, label]) => (
              <Pressable key={k || "all"} testID={`venue-section-${k || "all"}`} onPress={() => pick(k)} style={[styles.secChip, chipOn(k) && styles.segBtnOn]}>
                <Text style={[styles.segText, chipOn(k) && styles.segTextOn]}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        {tab === "venues" && section === "restaurants" ? (
          <Text style={styles.subtitle}>Only A-grade restaurants rated 4.0★ or higher by guests</Text>
        ) : null}
      </View>

      {tab === "luxe" ? (
        <LuxeList />
      ) : tab === "journal" ? (
        <JournalList />
      ) : isLoading ? (
        <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing["2xl"] }} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(v) => v.id}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing["3xl"], gap: spacing.md }}
          renderItem={({ item }) => <VenueCard v={item} onPress={() => router.push(`/venue/${item.id}`)} />}
          ListEmptyComponent={<Text style={styles.subtitle}>{section ? "No A-grade restaurants here yet." : bookable ? "No bookable venues here yet — turn off “Bookable now” to see every place." : "No venues found."}</Text>}
        />
      )}
    </View>
  );
}

function VenueCard({ v, onPress }: { v: Venue; onPress: () => void }) {
  return (
    <Pressable testID={`venue-${v.id}`} onPress={onPress} style={styles.card}>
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  title: { color: colors.onSurface, fontSize: 32, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 13 },
  segment: {
    flexDirection: "row", backgroundColor: colors.surfaceSecondary, borderRadius: radius.pill,
    padding: 4, borderWidth: 1, borderColor: colors.border,
  },
  segBtn: { flex: 1, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  segBtnOn: { backgroundColor: colors.brandPrimary },
  segText: { color: colors.onSurfaceSecondary, fontSize: 13, fontWeight: "700" },
  segTextOn: { color: colors.onBrandPrimary },
  search: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.pill,
    paddingHorizontal: spacing.lg, borderWidth: 1, borderColor: colors.border, marginTop: spacing.sm,
  },
  searchInput: { flex: 1, color: colors.onSurface, fontSize: 15, paddingVertical: 12 },
  card: {
    flex: 1, borderRadius: radius.lg, overflow: "hidden",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  cardImg: { width: "100%", height: 130 },
  whereBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.border },
  whereText: { color: colors.onSurface, fontSize: 12, fontWeight: "700" },
  planBadge: { position: "absolute", top: 94, right: spacing.sm, backgroundColor: colors.brandPrimary, borderRadius: radius.pill,
    paddingHorizontal: spacing.sm, paddingVertical: 3 },
  planBadgeText: { color: colors.onBrandPrimary, fontSize: 10, fontWeight: "900", letterSpacing: 0.5 },
  sectionRow: { flexDirection: "row", gap: spacing.sm, paddingRight: spacing.lg },
  secChip: { minHeight: 40, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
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
