import { Image } from "expo-image";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { EventItem } from "../api";
import { colors, fonts, spacing } from "../theme";
import { PressScale } from "@/src/motion";
import { SaveButton } from "./save-button";

/** Posh-style rail heading: big lowercase title, a short line under it, "all →" on the right. */
function RailHeader({ title, subtitle, testID, onSeeAll }: { title: string; subtitle?: string; testID: string; onSeeAll?: () => void }) {
  return (
    <View style={styles.head}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{title.toLowerCase()}</Text>
        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {onSeeAll ? (
        <Pressable testID={`${testID}-see-all`} onPress={onSeeAll} hitSlop={12} style={styles.seeAll}>
          <Text style={styles.seeAllText}>all</Text>
          <FeatherIcon name="arrow-right" size={16} color={colors.onSurface} />
        </Pressable>
      ) : null}
    </View>
  );
}

export const priceAt = (price: number, venue: string) => `${price > 0 ? `From $${price % 1 ? price.toFixed(2) : price.toFixed(0)}` : "Free"} at ${venue}`;
export const whenLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const tmr = new Date(today.getTime() + 864e5);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const day = same(d, today) ? "Tonight" : same(d, tmr) ? "Tomorrow" : d.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });
  return `${day} at ${d.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(" ", "").toLowerCase()}`;
};

type EventRailProps = {
  title: string; subtitle?: string; testID: string; events: EventItem[]; savedIds: Set<string>;
  onToggleSave: (id: string) => void; onOpen: (e: EventItem) => void; onSeeAll?: () => void;
};

/** A sideways-swiping row of parties (Tonight, This week, Saved…). Hidden when empty. */
export function EventRail({ title, subtitle, testID, events, savedIds, onToggleSave, onOpen, onSeeAll }: EventRailProps) {
  if (!events.length) return null;
  return (
    <View testID={testID} style={styles.rail}>
      <RailHeader title={title} subtitle={subtitle} testID={testID} onSeeAll={onSeeAll} />
      <FlatList
        data={events}
        keyExtractor={(e) => e.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <PressScale testID={`${testID}-${item.id}`} onPress={() => onOpen(item)} style={styles.poster}>
            <View style={styles.posterImg}>
              <Image source={item.image_url} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
              <View style={styles.eSave}>
                <SaveButton eventId={item.id} saved={savedIds.has(item.id)} onToggle={onToggleSave} />
              </View>
            </View>
            <Text style={styles.pTitle} numberOfLines={1}>{item.title}</Text>
            <Text style={styles.pMeta} numberOfLines={1}>{priceAt(item.price, item.venue_name)}</Text>
            <Text style={styles.pMeta} numberOfLines={1}>{whenLabel(item.date)}</Text>
          </PressScale>
        )}
      />
    </View>
  );
}

export type Place = { id: string; name: string; image_url: string; label: string; sub: string };

type PlaceRailProps = { title: string; subtitle?: string; testID: string; places: Place[]; onOpen: (p: Place) => void; onSeeAll?: () => void };

/** A sideways-swiping row of restaurants or Luxe eateries. Hidden when empty. */
export function PlaceRail({ title, subtitle, testID, places, onOpen, onSeeAll }: PlaceRailProps) {
  if (!places.length) return null;
  return (
    <View testID={testID} style={styles.rail}>
      <RailHeader title={title} subtitle={subtitle} testID={testID} onSeeAll={onSeeAll} />
      <FlatList
        data={places}
        keyExtractor={(p) => p.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <PressScale testID={`${testID}-${item.id}`} onPress={() => onOpen(item)} style={styles.place}>
            <View style={styles.placeImg}>
              <Image source={item.image_url} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            </View>
            <Text style={styles.pTitle} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.pLabel} numberOfLines={1}>{item.label}</Text>
            <Text style={styles.pMeta} numberOfLines={1}>{item.sub}</Text>
          </PressScale>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { gap: spacing.md },
  head: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: spacing.lg, gap: spacing.md },
  title: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 28, letterSpacing: -0.8, lineHeight: 32 },
  subtitle: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15, marginTop: 1 },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, paddingBottom: 2 },
  seeAllText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 17 },
  list: { paddingHorizontal: spacing.lg, gap: spacing.md },
  poster: { width: 216, gap: 3 },
  posterImg: { width: 216, height: 270, borderRadius: 10, overflow: "hidden", backgroundColor: colors.surfaceSecondary, marginBottom: spacing.sm },
  eSave: { position: "absolute", top: spacing.sm, right: spacing.sm },
  place: { width: 216, gap: 3 },
  placeImg: { width: 216, height: 216, borderRadius: 10, overflow: "hidden", backgroundColor: colors.surfaceSecondary, marginBottom: spacing.sm },
  pTitle: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 18, letterSpacing: -0.3 },
  pMeta: { color: colors.muted, fontFamily: fonts.medium, fontSize: 14 },
  pLabel: { color: colors.brandPrimary, fontFamily: fonts.semi, fontSize: 13 },
});
