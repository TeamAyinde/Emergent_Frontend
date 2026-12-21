import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { BirthdayBanner } from "@/src/birthday-banner";
import { FollowingUpdates } from "@/src/venue-updates";
import { api, DINING_KINDS, EventItem } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, fonts, radius, spacing } from "@/src/theme";
import { EventCard } from "@/src/home/event-card";
import { FeaturedCarousel } from "@/src/home/featured-carousel";
import { IntroVideo } from "@/src/home/intro-video";
import { LocationPicker } from "@/src/home/location-picker";
import { QuickActions } from "@/src/home/quick-actions";
import { BoothIcon, ConciergeIcon } from "@/src/home/section-icons";
import { EventRail, PlaceRail } from "@/src/home/rails";
import { useSaved } from "@/src/home/save-button";
import { useRequireSignIn } from "@/src/sign-in-prompt";
import { storage } from "@/src/utils/storage";
import { inGroup, ratingLabel, VENUE_GROUPS } from "@/src/venue-groups";

const CITY_KEY = "home_city";
// Second header = what's on now (changes by the day/week, set by venues and hosts). Permanent places and services
// (clubs, restaurants, bars, tables, afterhours, security, Luxe, concierge) are the main header above it.
const CATEGORIES = ["All", "Saved", "Following", "Tonight", "This Week", "Happy Hours", "Ladies Free Guest List", "Open Bar", "DJ", "Afterparties", "Special Events", "VIP"];

function matches(e: EventItem, c: string) {
  const hours = (new Date(e.date).getTime() - Date.now()) / 3600000;
  if (c === "Tonight") return hours <= 24;
  if (c === "This Week") return hours <= 24 * 7;
  if (c === "All") return true;
  if (c === "Tables") return e.has_tables;
  return e.tags.includes(c);
}

/** Morning before 12, afternoon until 5 pm, evening after (device local time). */
// One line under each place rail (Posh-style: lowercase title + a short mood line)
const RAIL_SUB: Record<string, string> = {
  clubs: "for the dancefloor", bars: "pour, taste, repeat", hotels: "rooftops, pools and late check-outs",
  afterhours: "when the night keeps going", restaurants: "dinner before the party",
};

function greetingFor(d: Date) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const isStaff = user?.role === "venue_owner" || user?.role === "admin";
  const requireSignIn = useRequireSignIn();
  const { ids: savedIds, toggle: toggleSave } = useSaved();
  const [category, setCategory] = useState("All");
  const [city, setCity] = useState("");
  useEffect(() => {
    storage.getItem(CITY_KEY, "").then((c) => {
      if (typeof c === "string") setCity(c);
    });
  }, []);
  const { data: events, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["events"],
    queryFn: () => api.listEvents(),
  });
  const { data: restaurants } = useQuery({ queryKey: ["venues", "", "restaurants"], queryFn: () => api.listVenues(undefined, "restaurants") });
  const { data: allVenues } = useQuery({ queryKey: ["venues", "", ""], queryFn: () => api.listVenues() });
  const { data: eateries } = useQuery({ queryKey: ["partners", "fine_dining", "", ""], queryFn: () => api.listPartners("fine_dining") });
  const { data: following } = useQuery({ queryKey: ["my-following"], queryFn: api.myFollowing, enabled: !!user });
  const { data: articles } = useQuery({ queryKey: ["journal"], queryFn: () => api.listArticles() });
  const { data: unread } = useQuery({ queryKey: ["concierge-unread"], queryFn: () => api.conciergeUnread(), refetchInterval: 15000, enabled: !!user });

  // every city with parties or A-grade restaurants, busiest first
  const partyCount = new Map<string, number>();
  (events ?? []).forEach((e) => partyCount.set(e.city, (partyCount.get(e.city) ?? 0) + 1));
  (restaurants ?? []).forEach((v) => partyCount.set(v.city, partyCount.get(v.city) ?? 0));
  (allVenues ?? []).forEach((v) => partyCount.set(v.city, partyCount.get(v.city) ?? 0));
  const cityOptions = [...partyCount.entries()]
    .map(([c, parties]) => ({ city: c, parties }))
    .sort((a, b) => b.parties - a.parties || a.city.localeCompare(b.city));
  const activeCity = partyCount.has(city) ? city : "";
  const inCity = (c: string) => !activeCity || c === activeCity;

  const followSet = new Set(following?.venue_ids ?? []);
  const cityEvents = (events ?? []).filter((e) => inCity(e.city));
  const filtered = cityEvents.filter((e) =>
    category === "Following" ? followSet.has(e.venue_id) : category === "Saved" ? savedIds.has(e.id) : matches(e, category));
  const promoted = cityEvents.filter((e) => e.spotlight || e.featured);
  const featured = (promoted.length ? promoted : cityEvents).slice(0, 6);
  const tonight = cityEvents.filter((e) => matches(e, "Tonight"));
  const thisWeek = cityEvents.filter((e) => matches(e, "This Week") && !matches(e, "Tonight"));
  const saved = cityEvents.filter((e) => savedIds.has(e.id));
  const restaurantPlaces = (restaurants ?? []).filter((v) => inCity(v.city)).map((v) => ({
    id: v.id, name: v.name, image_url: v.image_url, label: v.cuisine || v.category,
    sub: `★ ${(v.guest_rating ?? v.rating).toFixed(1)} · ${v.city} · ${v.price_range}`,
  }));
  // Clubs, bars, hotels and afterhours spots on the main board (restaurants have their own A-grade rail)
  const venueRails = VENUE_GROUPS.filter((g) => g.key !== "restaurants").map((g) => ({
    ...g,
    places: (allVenues ?? []).filter((v) => inCity(v.city) && inGroup(v, g.key)).slice(0, 12).map((v) => ({
      id: v.id, name: v.name, image_url: v.image_url, label: v.verified ? `${v.category} · ✓ Verified` : v.category,
      sub: `${ratingLabel(v)} · ${v.city}${v.price_range ? ` · ${v.price_range}` : ""}`,
    })),
  }));
  const eateryPlaces = (eateries ?? []).filter((p) => inCity(p.city)).map((p) => ({
    id: p.id, name: p.name, image_url: p.image_url, label: (p.kind && DINING_KINDS[p.kind]) || "Fine dining",
    sub: `★ ${p.rating.toFixed(1)} · ${p.city}${p.country ? `, ${p.country}` : ""}`,
  }));

  const journalPlaces = (articles ?? []).slice(0, 10).map((a) => ({
    id: a.id, name: a.title, image_url: a.cover_image, label: a.category.toUpperCase(), sub: a.summary,
  }));

  const openEvent = (e: EventItem) => router.push(`/event/${e.id}`);
  const openSection = (key: string) => router.push(`/section/${key}`);
  const openLuxe = (cat?: string) => router.push({ pathname: "/(tabs)/venues", params: { ...(cat ? { cat } : {}), t: String(Date.now()) } });
  const changeCity = (c: string) => {
    setCity(c);
    storage.setItem(CITY_KEY, c);
  };
  // Main header: permanent places and services, each opens its own page
  const actions = [
    { key: "clubs", label: "Clubs", emoji: "💃🕺", onPress: () => openSection("clubs") },
    { key: "restaurants", label: "Restaurants", emoji: "🍽️", onPress: () => openSection("restaurants") },
    { key: "bars", label: "Bars & Lounges", emoji: "🍸", onPress: () => openSection("bars") },
    { key: "tables", label: "Tables", node: <BoothIcon />, onPress: () => openSection("tables") },
    { key: "afterhours", label: "Afterhours", emoji: "🌙", onPress: () => openSection("afterhours") },
    { key: "security", label: "Private Security", emoji: "🛡️", onPress: () => router.push("/security") },
    { key: "luxe", label: "Luxe", emoji: "🛩️", onPress: () => openLuxe() },
    { key: "concierge", label: "Concierge", node: <ConciergeIcon />, onPress: () => router.push("/concierge-services") },
  ];

  const listHeader = (
    <View style={styles.listHeader}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.xs }}>
        <Text style={styles.greeting} testID="home-hello" numberOfLines={1}>
          {user ? `${greetingFor(new Date())}, ` : "Welcome to Nocturne"}
          {user ? <Text style={styles.greetingName} testID="home-name">{user.full_name?.split(" ")[0] ?? "friend"}</Text> : null}
        </Text>
        <LocationPicker headline city={activeCity} options={cityOptions} onChange={changeCity} onSearchElsewhere={() => router.push("/search")} />
      </View>
      <QuickActions actions={actions} />
      {user ? <BirthdayBanner /> : null}
      {category === "All" ? <IntroVideo /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {CATEGORIES.map((c) => {
          const selected = c === category;
          return (
            <Pressable
              key={c}
              testID={`chip-${c}`}
              onPress={() => (c === "Happy Hours" ? router.push("/happy-hours") : setCategory(c))}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{c}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {category === "All" ? (
        <>
          <FeaturedCarousel events={featured} savedIds={savedIds} onToggleSave={toggleSave} onOpen={openEvent} />
          <EventRail title="Saved" subtitle="the nights you don't want to miss" testID="rail-saved" events={saved} savedIds={savedIds} onToggleSave={toggleSave}
            onOpen={openEvent} onSeeAll={() => setCategory("Saved")} />
          <EventRail title="Tonight" subtitle="doors open in a few hours" testID="rail-tonight" events={tonight} savedIds={savedIds} onToggleSave={toggleSave}
            onOpen={openEvent} onSeeAll={() => setCategory("Tonight")} />
          <EventRail title="This week" subtitle="plan the week ahead" testID="rail-week" events={thisWeek} savedIds={savedIds} onToggleSave={toggleSave}
            onOpen={openEvent} onSeeAll={() => setCategory("This Week")} />
          {venueRails.map((g) => (
            <PlaceRail key={g.key} title={g.title} subtitle={RAIL_SUB[g.key]} testID={`rail-${g.key}`} places={g.places}
              onOpen={(p) => router.push(`/venue/${p.id}`)} onSeeAll={() => openSection(g.key)} />
          ))}
          <PlaceRail title="Restaurants" subtitle="A-grade dinner before the party" testID="rail-restaurants" places={restaurantPlaces}
            onOpen={(p) => router.push(`/venue/${p.id}`)} onSeeAll={() => openSection("restaurants")} />
          <PlaceRail title="Luxe eateries" subtitle="fine dining for members" testID="rail-luxe" places={eateryPlaces}
            onOpen={(p) => (user ? router.push(`/partner/${p.id}`) : requireSignIn(`/partner/${p.id}`))} onSeeAll={() => openLuxe("fine_dining")} />
          <PlaceRail title="Journal" subtitle="stories from the night" testID="rail-journal" places={journalPlaces}
            onOpen={(p) => router.push(`/journal/${p.id}`)} />
          {filtered.length ? (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Text style={styles.sectionTitle}>all parties</Text>
              <Text style={styles.sectionSub}>{activeCity ? `everything on in ${activeCity}` : "everything on Nocturne"}</Text>
            </View>
          ) : null}
        </>
      ) : null}
      {category === "Following" && user ? <FollowingUpdates /> : null}
    </View>
  );
  const needsAccount = !user && (category === "Following" || category === "Saved");

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.headerTop}>
        <Image
          source={require("@/assets/images/logo-wordmark.png")}
          style={styles.wordmark}
          contentFit="contain"
          accessibilityLabel="Nocturne"
          testID="home-logo"
        />
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <Pressable testID="home-search-btn" onPress={() => router.push("/search")} style={styles.scanBtn}>
            <FeatherIcon name="search" color={colors.brandPrimary} size={20} />
          </Pressable>
          {user ? (
            <Pressable testID="home-concierge-btn" onPress={() => router.push("/concierge")} style={styles.scanBtn}>
              <FeatherIcon name="message-circle" color={colors.brandPrimary} size={20} />
              {unread?.unread ? <View style={styles.unreadDot} testID="concierge-unread-dot" /> : null}
            </Pressable>
          ) : (
            <Pressable testID="home-signin-btn" onPress={() => requireSignIn()} style={styles.signIn}>
              <Text style={styles.signInText}>Sign in</Text>
            </Pressable>
          )}
          {user?.role === "venue_owner" || user?.role === "admin" ? (
            <Pressable testID="home-host-btn" onPress={() => router.push("/host/new-event")} style={styles.scanBtn}>
              <FeatherIcon name="plus" color={colors.brandPrimary} size={20} />
            </Pressable>
          ) : null}
        {isStaff ? (
          <Pressable
            testID="scan-btn"
            onPress={() => router.push("/checkin")}
            style={styles.scanBtn}
          >
            <FeatherIcon name="maximize" color={colors.brandPrimary} size={20} />
          </Pressable>
        ) : null}
        </View>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.brandPrimary} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <EventCard item={item} saved={savedIds.has(item.id)} onToggleSave={toggleSave} onPress={() => openEvent(item)} />
            </View>
          )}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing["3xl"], gap: spacing.lg }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={colors.brandPrimary} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={
            <View style={styles.empty} testID="home-empty">
              <Text style={styles.emptyTitle}>
                {needsAccount ? "Sign in to see this list"
                  : category === "Following" ? "No parties from venues you follow"
                  : category === "Saved" ? "No saved parties yet" : "No events match"}
              </Text>
              <Text style={styles.emptyText}>
                {needsAccount ? "Save parties and follow venues with a free account."
                  : category === "Following" ? "Open a venue and tap Follow to see its parties here."
                  : category === "Saved" ? "Tap the heart on any party to keep it here."
                  : activeCity ? `Nothing in ${activeCity} for this filter — try another city.` : "Try another filter or pull to refresh."}
              </Text>
              {needsAccount ? (
                <Pressable testID="home-empty-signin" onPress={() => requireSignIn()} style={[styles.signIn, { marginTop: spacing.lg }]}>
                  <Text style={styles.signInText}>Sign in</Text>
                </Pressable>
              ) : null}
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  wordmark: { width: 160, height: 25, flexShrink: 1 },
  greeting: { color: colors.muted, fontFamily: fonts.medium, fontSize: 16, marginTop: spacing.sm },
  greetingName: { color: colors.onSurfaceSecondary, fontFamily: fonts.semi },
  scanBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  listHeader: { gap: spacing.lg, paddingTop: spacing.xs },
  sectionTitle: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 28, letterSpacing: -0.8 },
  sectionSub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15 },
  signIn: { minHeight: 44, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  signInText: { color: colors.onBrandPrimary, fontSize: 14, fontWeight: "800" },
  unreadDot: { position: "absolute", top: 8, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brandSecondary },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center" },
  chip: {
    flexShrink: 0, height: 40, paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  chipSelected: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontSize: 13, fontWeight: "600" },
  chipTextSelected: { color: colors.onBrandPrimary },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", paddingTop: spacing["2xl"], paddingHorizontal: spacing.xl },
  emptyTitle: { color: colors.onSurface, fontSize: 18, fontWeight: "700", textAlign: "center" },
  emptyText: { color: colors.muted, marginTop: spacing.sm, textAlign: "center" },
});
