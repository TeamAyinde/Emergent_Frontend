import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, EventItem, Venue } from "@/src/api";
import { EventCard } from "@/src/home/event-card";
import { useSaved } from "@/src/home/save-button";
import { colors, radius, spacing } from "@/src/theme";
import { VenueCard } from "@/src/venue-card";

/** What a venue is, from its category plus the words in its name/description (imported listings put wine bars,
 *  hookah lounges and breweries under "Bars & Lounges"). */
const text = (v: Venue) => `${v.category} ${v.name} ${v.description ?? ""}`.toLowerCase();
const isClub = (v: Venue) => /nightclub|^club$/i.test(v.category) || /\bnight ?club\b/.test(text(v));
const isSports = (v: Venue) => /sports? bar/.test(text(v));
const isLounge = (v: Venue) => /lounge|hookah/.test(text(v)) && !isClub(v);
const isWine = (v: Venue) => /wine bar|wine/.test(text(v)) && /bar/i.test(v.category);
const isBrewery = (v: Venue) => /brewery|brewing|taproom/.test(text(v));
const isHookah = (v: Venue) => /hookah/.test(text(v));
const isBarCat = (v: Venue) => /bar|lounge|rooftop|brewery|pub|saloon|tavern/i.test(v.category);
const isRestaurant = (v: Venue) => /restaurant|eatery|bistro|grill|steakhouse|trattoria|brasserie|dining|sushi|kitchen/i.test(v.category);
const isEventVenue = (v: Venue) => /event venue|banquet|hall/i.test(v.category);
const isHotel = (v: Venue) => /hotel/i.test(v.category);
const isAfterhours = (v: Venue) => /afterhours|after hours|after-hours/.test(text(v));
const bookable = (v: Venue) => !!v.verified;

type Filter = { key: string; label: string; test: (v: Venue) => boolean };
type Group = { title: string; sub: string; test: (v: Venue) => boolean };
type Section = {
  emoji: string; title: string; intro: string; base: (v: Venue) => boolean; filters: Filter[];
  cuisines?: boolean; events?: (e: EventItem) => boolean; eventsTitle?: string;
  groups?: Group[]; // "All" view: places under a heading per type
};

const G = {
  clubs: { title: "💃 Clubs", sub: "Nightclubs with DJs, dance floors and VIP tables", test: isClub },
  lounges: { title: "🛋️ Lounges", sub: "Lounges and hookah lounges for a slower night", test: isLounge },
  sports: { title: "🏈 Sports bars", sub: "Big screens, game nights and wings", test: isSports },
  breweries: { title: "🍺 Breweries", sub: "Taprooms and craft beer", test: isBrewery },
  wine: { title: "🍷 Wine bars", sub: "By the glass, small plates", test: isWine },
  bars: { title: "🍸 Bars", sub: "Cocktail bars, rooftops, pubs and speakeasies", test: (v: Venue) => isBarCat(v) && !isClub(v) },
  restaurants: { title: "🍽️ Restaurants", sub: "Dinner before the night starts", test: isRestaurant },
  hotels: { title: "🏨 Hotels", sub: "Rooftops, pools and hotel bars", test: isHotel },
  venues: { title: "🎉 Event venues", sub: "Halls, lofts and rooftops for private events", test: isEventVenue },
};

const SECTIONS: Record<string, Section> = {
  clubs: {
    emoji: "💃🕺", title: "Clubs", intro: "Every club, lounge and bar: guest lists, DJs and bookable tables.",
    base: (v) => isClub(v) || isBarCat(v) || isEventVenue(v),
    filters: [
      { key: "all", label: "All venues", test: () => true },
      { key: "tables", label: "🍾 Bookable tables", test: bookable },
      { key: "clubs", label: "Clubs", test: isClub },
      { key: "bars", label: "Bars", test: (v) => isBarCat(v) && !isClub(v) && !isSports(v) && !isLounge(v) },
      { key: "sports", label: "Sports bars", test: isSports },
      { key: "lounges", label: "Lounges", test: isLounge },
    ],
    events: (e) => !e.tags.includes("Afterhours"), eventsTitle: "Upcoming parties",
    groups: [G.clubs, G.lounges, G.sports, G.breweries, G.wine, G.bars, G.venues],
  },
  restaurants: {
    emoji: "🍽️", title: "Restaurants", intro: "From fine dining to late-night bites. Pick a cuisine.",
    base: isRestaurant, cuisines: true,
    filters: [
      { key: "all", label: "All", test: () => true },
      { key: "a", label: "A-grade", test: (v) => v.health_grade === "A" },
      { key: "tables", label: "🍾 Book a table", test: bookable },
    ],
  },
  bars: {
    emoji: "🍸", title: "Bars & Lounges", intro: "Cocktail bars, rooftops, wine bars, lounges, sports bars and breweries.",
    base: (v) => isBarCat(v) && !isClub(v),
    filters: [
      { key: "all", label: "All", test: () => true },
      { key: "cocktail", label: "Cocktail bars", test: (v) => /cocktail|speakeasy/.test(text(v)) },
      { key: "lounges", label: "Lounges", test: isLounge },
      { key: "rooftop", label: "Rooftops", test: (v) => /rooftop|sky/.test(text(v)) },
      { key: "wine", label: "Wine bars", test: isWine },
      { key: "sports", label: "Sports bars", test: isSports },
      { key: "hookah", label: "Hookah", test: isHookah },
      { key: "brewery", label: "Breweries", test: isBrewery },
    ],
    groups: [G.lounges, G.sports, G.breweries, G.wine, G.bars],
  },
  tables: {
    emoji: "🍾", title: "Book a table", intro: "Tables and bottle service at clubs, restaurants, venues and special events. Booked and paid in the app.",
    base: bookable,
    filters: [
      { key: "all", label: "All", test: () => true },
      { key: "clubs", label: "Clubs", test: (v) => isClub(v) || isBarCat(v) },
      { key: "restaurants", label: "Restaurants", test: isRestaurant },
      { key: "venues", label: "Venues & hotels", test: (v) => isEventVenue(v) || isHotel(v) },
    ],
    events: (e) => e.has_tables, eventsTitle: "Parties & special events with tables",
    groups: [G.clubs, G.lounges, G.bars, G.restaurants, G.hotels, G.venues],
  },
  afterhours: {
    emoji: "🌙", title: "Afterhours", intro: "Where the night keeps going: regular afterhours spots and afterhours parties.",
    base: isAfterhours,
    filters: [{ key: "all", label: "All", test: () => true }],
    events: (e) => e.tags.includes("Afterhours") || e.tags.includes("Afterparties"), eventsTitle: "Afterhours & afterparties",
  },
  hotels: {
    emoji: "🏨", title: "Hotels", intro: "Hotels with rooftops, lounges and nightlife.",
    base: isHotel,
    filters: [{ key: "all", label: "All", test: () => true }, { key: "tables", label: "Bookable", test: bookable }],
  },
};

export default function SectionPage() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const sec = SECTIONS[key ?? ""] ?? SECTIONS.clubs;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState("all");
  const [cuisine, setCuisine] = useState("");
  const [q, setQ] = useState("");
  const { ids: savedIds, toggle } = useSaved();
  const { data: venues, isLoading } = useQuery({ queryKey: ["venues", "", ""], queryFn: () => api.listVenues() });
  const { data: events } = useQuery({ queryKey: ["events"], queryFn: () => api.listEvents(), enabled: !!sec.events });

  const base = (venues ?? []).filter(sec.base);
  const cuisines = sec.cuisines
    ? [...base.reduce((m, v) => (v.cuisine ? m.set(v.cuisine, (m.get(v.cuisine) ?? 0) + 1) : m), new Map<string, number>())]
        .sort((a, b) => b[1] - a[1]).map(([c]) => c)
    : [];
  const f = sec.filters.find((x) => x.key === filter) ?? sec.filters[0];
  const term = q.trim().toLowerCase();
  const list = base.filter((v) => f.test(v) && (!cuisine || v.cuisine === cuisine) && (!term || text(v).includes(term) || v.city.toLowerCase().includes(term)));
  const evs = sec.events ? (events ?? []).filter(sec.events).slice(0, 10) : [];

  // "All" view with no search: a heading per type (restaurants: per cuisine), two places per row
  const groups: Group[] | null = filter === "all" && !term && !cuisine
    ? sec.cuisines
      ? [...cuisines.map((c) => ({ title: c, sub: `${c} restaurants`, test: (v: Venue) => v.cuisine === c })),
        { title: "More restaurants", sub: "", test: () => true }]
      : sec.groups ?? null
    : null;
  type Row = { kind: "h"; title: string; sub: string; n: number } | { kind: "r"; a: Venue; b?: Venue };
  const rows: Row[] = [];
  const pairs = (vs: Venue[]) => { for (let i = 0; i < vs.length; i += 2) rows.push({ kind: "r", a: vs[i], b: vs[i + 1] }); };
  if (groups) {
    const left = new Set(list.map((v) => v.id));
    for (const g of groups) {
      const vs = list.filter((v) => left.has(v.id) && g.test(v));
      if (!vs.length) continue;
      vs.forEach((v) => left.delete(v.id));
      rows.push({ kind: "h", title: g.title, sub: g.sub, n: vs.length });
      pairs(vs);
    }
    const rest = list.filter((v) => left.has(v.id));
    if (rest.length) { rows.push({ kind: "h", title: "More places", sub: "", n: rest.length }); pairs(rest); }
  } else {
    pairs(list);
  }

  const header = (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.intro}>{sec.intro}</Text>
      <View style={styles.search}>
        <FeatherIcon name="search" size={16} color={colors.muted} />
        <TextInput testID="section-search" value={q} onChangeText={setQ} placeholder={key === "tables" ? "Search venues" : `Search ${sec.title.toLowerCase()}`} placeholderTextColor={colors.muted} style={styles.searchInput} />
      </View>
      {sec.filters.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {sec.filters.map((x) => (
            <Pressable key={x.key} testID={`section-filter-${x.key}`} onPress={() => setFilter(x.key)} style={[styles.chip, filter === x.key && styles.chipOn]}>
              <Text style={[styles.chipText, filter === x.key && styles.chipTextOn]}>{x.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {cuisines.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {["", ...cuisines].map((c) => (
            <Pressable key={c || "any"} testID={`cuisine-${c || "any"}`} onPress={() => setCuisine(c)} style={[styles.chip, styles.chipSmall, cuisine === c && styles.chipOn]}>
              <Text style={[styles.chipText, cuisine === c && styles.chipTextOn]}>{c || "Any cuisine"}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {evs.length ? (
        <View style={{ gap: spacing.md }}>
          <Text style={styles.h2}>{sec.eventsTitle}</Text>
          {evs.map((e) => (
            <EventCard key={e.id} item={e} saved={savedIds.has(e.id)} onToggleSave={toggle} onPress={() => router.push(`/event/${e.id}`)} />
          ))}
          {!groups ? <Text style={styles.h2}>Places</Text> : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={[styles.top, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="section-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>{sec.emoji} {sec.title}</Text>
        <View style={{ width: 40 }} />
      </View>
      {isLoading ? <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing.xl }} /> : (
        <FlatList
          data={rows}
          keyExtractor={(r, i) => (r.kind === "h" ? `h-${r.title}` : `r-${r.a.id}-${i}`)}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["3xl"] }}
          ListHeaderComponent={header}
          renderItem={({ item }) => item.kind === "h" ? (
            <View style={styles.groupHead} testID={`group-${item.title}`}>
              <Text style={styles.h2}>{item.title} <Text style={styles.count}>{item.n}</Text></Text>
              {item.sub ? <Text style={styles.groupSub}>{item.sub}</Text> : null}
            </View>
          ) : (
            <View style={styles.pair}>
              <VenueCard v={item.a} onPress={() => router.push(`/venue/${item.a.id}`)} />
              {item.b ? <VenueCard v={item.b} onPress={() => router.push(`/venue/${item.b!.id}`)} /> : <View style={{ flex: 1 }} />}
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {key === "tables" ? "No venues take table bookings here yet. When a business claims its page, its tables show up here."
                : key === "afterhours" ? "Afterhours spots appear here once venues list as Afterhours." : "Nothing here yet. Try another filter."}
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, textAlign: "center", color: colors.onSurface, fontSize: 22, fontWeight: "800" },
  intro: { color: colors.onSurfaceSecondary, fontSize: 14, lineHeight: 20 },
  h2: { color: colors.onSurface, fontSize: 19, fontWeight: "800" },
  search: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surfaceSecondary, borderRadius: radius.pill, paddingHorizontal: spacing.lg, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, color: colors.onSurface, fontSize: 15, paddingVertical: 12 },
  chips: { gap: spacing.sm, paddingRight: spacing.lg },
  chip: { minHeight: 40, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, justifyContent: "center" },
  chipSmall: { minHeight: 34, paddingHorizontal: spacing.md },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontSize: 13, fontWeight: "700" },
  chipTextOn: { color: colors.onBrandPrimary },
  groupHead: { marginTop: spacing.md, gap: 2, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  groupSub: { color: colors.muted, fontSize: 13 },
  count: { color: colors.brandPrimary, fontSize: 15, fontWeight: "800" },
  pair: { flexDirection: "row", gap: spacing.md },
  empty: { color: colors.muted, textAlign: "center", marginTop: spacing.xl, paddingHorizontal: spacing.lg },
});
