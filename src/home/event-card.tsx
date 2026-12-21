import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { EventItem } from "../api";
import { FeaturedBadge } from "../featured-badge";
import { LevelBadge } from "../levels";
import { colors, radius, spacing } from "../theme";
import { SaveButton } from "./save-button";

type Props = { item: EventItem; saved: boolean; onToggleSave: (id: string) => void; onPress: () => void };

export function EventCard({ item, saved, onToggleSave, onPress }: Props) {
  const d = new Date(item.date);
  return (
    <Pressable testID={`event-card-${item.id}`} onPress={onPress} style={styles.card}>
      <Image source={item.image_url} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient
        colors={["transparent", "rgba(9,9,11,0.3)", "rgba(9,9,11,0.95)"]}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.cardTop}>
        <View style={styles.dateBadge}>
          <Text style={styles.dateDay}>{d.getDate()}</Text>
          <Text style={styles.dateMonth}>{d.toLocaleString("en", { month: "short" }).toUpperCase()}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" }}>
          <View style={{ alignItems: "flex-end", gap: 6 }}>
            {item.spotlight ? <FeaturedBadge testID={`event-spotlight-${item.id}`} label="SPOTLIGHT" />
              : item.featured ? <FeaturedBadge testID={`event-featured-${item.id}`} /> : null}
            <View style={styles.cityBadge}>
              <FeatherIcon name="map-pin" color={colors.onSurface} size={10} />
              <Text style={styles.cityText}>{item.city}</Text>
            </View>
            <LevelBadge level={item.min_level} />
          </View>
          <SaveButton eventId={item.id} saved={saved} onToggle={onToggleSave} />
        </View>
      </View>
      <View style={styles.cardBottom}>
        <View style={{ flexDirection: "row", gap: spacing.xs, marginBottom: spacing.xs }}>
          {item.tags.slice(0, 2).map((t) => (
            <View key={t} style={styles.tag}>
              <Text style={styles.tagText}>{t}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
        <View style={styles.cardMeta}>
          <Text style={styles.cardVenue} numberOfLines={1}>
            {item.venue_name} · {d.toLocaleDateString("en", { weekday: "short" })}{" "}
            {item.doors_at ? `doors ${new Date(item.doors_at).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })} · ` : ""}
            {d.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}
          </Text>
          <Text style={styles.cardPrice}>${item.price.toFixed(0)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 240, borderRadius: radius.lg, overflow: "hidden",
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  cardTop: {
    position: "absolute", top: spacing.md, left: spacing.md, right: spacing.md,
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start",
  },
  dateBadge: {
    backgroundColor: "rgba(9,9,11,0.7)", borderRadius: radius.md,
    paddingHorizontal: spacing.sm, paddingVertical: 6, alignItems: "center",
    borderWidth: 1, borderColor: colors.brandPrimary,
  },
  dateDay: { color: colors.brandPrimary, fontWeight: "800", fontSize: 18, lineHeight: 20 },
  dateMonth: { color: colors.brandPrimary, fontSize: 10, letterSpacing: 1, fontWeight: "700" },
  cityBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(9,9,11,0.6)", paddingHorizontal: spacing.sm, paddingVertical: 4,
    borderRadius: radius.pill,
  },
  cityText: { color: colors.onSurface, fontSize: 11, fontWeight: "600" },
  cardBottom: { position: "absolute", bottom: spacing.lg, left: spacing.lg, right: spacing.lg },
  tag: {
    backgroundColor: "rgba(220,38,38,0.85)", paddingHorizontal: spacing.sm, paddingVertical: 3,
    borderRadius: radius.sm,
  },
  tagText: { color: colors.onBrandSecondary, fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  cardTitle: { color: colors.onSurface, fontSize: 22, fontWeight: "800" },
  cardMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.xs, gap: spacing.sm },
  cardVenue: { color: colors.muted, fontSize: 13, flex: 1 },
  cardPrice: { color: colors.brandPrimary, fontSize: 18, fontWeight: "800" },
});
