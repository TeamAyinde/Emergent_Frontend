import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { EventItem } from "../api";
import { colors, radius, spacing } from "../theme";
import { SaveButton } from "./save-button";
import { useContentWidth } from "../layout";

const HEIGHT = 300;
const SLIDE_MS = 4500;

type Props = { events: EventItem[]; savedIds: Set<string>; onToggleSave: (id: string) => void; onOpen: (e: EventItem) => void };

/** Big swipeable banner of featured parties; slides on its own until the guest touches it. */
export function FeaturedCarousel({ events, savedIds, onToggleSave, onOpen }: Props) {
  const { width } = useContentWidth();
  const ref = useRef<FlatList<EventItem>>(null);
  const [index, setIndex] = useState(0);
  const [touching, setTouching] = useState(false);
  const count = events.length;

  useEffect(() => {
    if (count < 2 || touching) return;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % count;
        ref.current?.scrollToOffset({ offset: next * width, animated: true });
        return next;
      });
    }, SLIDE_MS);
    return () => clearInterval(t);
  }, [count, touching, width]);

  if (!count) return null;
  return (
    <View testID="featured-carousel">
      <FlatList
        ref={ref}
        data={events}
        keyExtractor={(e) => e.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onScrollBeginDrag={() => setTouching(true)}
        onMomentumScrollEnd={(e) => {
          setIndex(Math.min(count - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width))));
          setTouching(false);
        }}
        renderItem={({ item }) => {
          const d = new Date(item.date);
          return (
            <View style={{ width, paddingHorizontal: spacing.lg }}>
              <Pressable testID={`featured-${item.id}`} onPress={() => onOpen(item)} style={styles.slide}>
                <Image source={item.image_url} style={StyleSheet.absoluteFill} contentFit="cover" />
                <LinearGradient colors={["rgba(9,9,11,0.15)", "rgba(9,9,11,0.35)", "rgba(9,9,11,0.97)"]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
                <View style={styles.top}>
                  <View style={styles.flag}>
                    <Text style={styles.flagText}>{item.spotlight ? "SPOTLIGHT" : item.featured ? "FEATURED" : "COMING UP"}</Text>
                  </View>
                  <SaveButton eventId={item.id} saved={savedIds.has(item.id)} onToggle={onToggleSave} />
                </View>
                <View style={styles.bottom}>
                  <Text style={styles.when}>
                    {d.toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" }).toUpperCase()} · {item.city.toUpperCase()}
                  </Text>
                  <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                  <View style={styles.row}>
                    <Text style={styles.venue} numberOfLines={1}>{item.venue_name}</Text>
                    <View style={styles.cta}>
                      <Text style={styles.ctaText}>{item.price > 0 ? `From $${item.price.toFixed(0)}` : "Free entry"}</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            </View>
          );
        }}
      />
      {count > 1 ? (
        <View style={styles.dots}>
          {events.map((e, i) => (
            <View key={e.id} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    height: HEIGHT, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", padding: spacing.md },
  flag: { backgroundColor: colors.brandPrimary, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 5 },
  flagText: { color: colors.onBrandPrimary, fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  bottom: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg, gap: 6 },
  when: { color: colors.brandPrimary, fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  title: { color: colors.onSurface, fontSize: 28, fontWeight: "800", lineHeight: 32 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md, marginTop: 2 },
  venue: { color: colors.onSurfaceSecondary, fontSize: 14, flex: 1 },
  cta: { backgroundColor: colors.brandPrimary, borderRadius: radius.pill, paddingHorizontal: spacing.lg, minHeight: 36, justifyContent: "center" },
  ctaText: { color: colors.onBrandPrimary, fontSize: 13, fontWeight: "800" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: spacing.md },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.borderStrong },
  dotOn: { width: 20, backgroundColor: colors.brandPrimary },
});
