import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import FeatherIcon from "@react-native-vector-icons/feather";

import { EventItem } from "../api";
import { colors, radius, spacing } from "../theme";
import { SaveButton } from "./save-button";

function RailHeader({ title, testID, onSeeAll }: { title: string; testID: string; onSeeAll?: () => void }) {
  return (
    <View style={styles.head}>
      <Text style={styles.title}>{title}</Text>
      {onSeeAll ? (
        <Pressable testID={`${testID}-see-all`} onPress={onSeeAll} hitSlop={12} style={styles.seeAll}>
          <Text style={styles.seeAllText}>See all</Text>
          <FeatherIcon name="chevron-right" size={14} color={colors.brandPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}

type EventRailProps = {
  title: string; testID: string; events: EventItem[]; savedIds: Set<string>;
  onToggleSave: (id: string) => void; onOpen: (e: EventItem) => void; onSeeAll?: () => void;
};

/** A sideways-swiping row of parties (Tonight, This week, Saved…). Hidden when empty. */
export function EventRail({ title, testID, events, savedIds, onToggleSave, onOpen, onSeeAll }: EventRailProps) {
  if (!events.length) return null;
  return (
    <View testID={testID} style={styles.rail}>
      <RailHeader title={title} testID={testID} onSeeAll={onSeeAll} />
      <FlatList
        data={events}
        keyExtractor={(e) => e.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const d = new Date(item.date);
          return (
            <Pressable testID={`${testID}-${item.id}`} onPress={() => onOpen(item)} style={styles.eCard}>
              <Image source={item.image_url} style={StyleSheet.absoluteFill} contentFit="cover" />
              <LinearGradient colors={["transparent", "rgba(9,9,11,0.95)"]} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
              <View style={styles.eSave}>
                <SaveButton eventId={item.id} saved={savedIds.has(item.id)} onToggle={onToggleSave} />
              </View>
              <View style={styles.eBottom}>
                <Text style={styles.eWhen}>
                  {d.toLocaleDateString("en", { weekday: "short" }).toUpperCase()} · {d.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}
                </Text>
                <Text style={styles.eTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.eMeta} numberOfLines={1}>{item.venue_name} · ${item.price.toFixed(0)}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

export type Place = { id: string; name: string; image_url: string; label: string; sub: string };

type PlaceRailProps = { title: string; testID: string; places: Place[]; onOpen: (p: Place) => void; onSeeAll?: () => void };

/** A sideways-swiping row of restaurants or Luxe eateries. Hidden when empty. */
export function PlaceRail({ title, testID, places, onOpen, onSeeAll }: PlaceRailProps) {
  if (!places.length) return null;
  return (
    <View testID={testID} style={styles.rail}>
      <RailHeader title={title} testID={testID} onSeeAll={onSeeAll} />
      <FlatList
        data={places}
        keyExtractor={(p) => p.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable testID={`${testID}-${item.id}`} onPress={() => onOpen(item)} style={styles.pCard}>
            <Image source={item.image_url} style={styles.pImg} contentFit="cover" />
            <View style={styles.pBody}>
              <Text style={styles.pLabel} numberOfLines={1}>{item.label.toUpperCase()}</Text>
              <Text style={styles.pName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.pSub} numberOfLines={1}>{item.sub}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { gap: spacing.md },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg },
  title: { color: colors.onSurface, fontSize: 20, fontWeight: "800" },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 32 },
  seeAllText: { color: colors.brandPrimary, fontSize: 13, fontWeight: "700" },
  list: { paddingHorizontal: spacing.lg, gap: spacing.md },
  eCard: {
    width: 200, height: 250, borderRadius: radius.lg, overflow: "hidden",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  eSave: { position: "absolute", top: spacing.sm, right: spacing.sm },
  eBottom: { position: "absolute", left: spacing.md, right: spacing.md, bottom: spacing.md, gap: 3 },
  eWhen: { color: colors.brandPrimary, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  eTitle: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  eMeta: { color: colors.muted, fontSize: 12 },
  pCard: {
    width: 170, borderRadius: radius.lg, overflow: "hidden",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  pImg: { width: "100%", height: 110 },
  pBody: { padding: spacing.md, gap: 3 },
  pLabel: { color: colors.brandPrimary, fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  pName: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  pSub: { color: colors.muted, fontSize: 12 },
});
