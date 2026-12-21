import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { DAYS, fmtDays, fmtTime, todayIdx } from "@/src/happy-hours";
import { colors, radius, spacing } from "@/src/theme";

/** Happy-hour deals the venues post (second-header "Happy Hours"). */
export default function HappyHours() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [day, setDay] = useState(todayIdx);
  const { data, isLoading } = useQuery({ queryKey: ["happy-hours", day], queryFn: () => api.happyHours(day) });
  return (
    <View style={styles.root}>
      <View style={[styles.top, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="hh-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>🍹 Happy Hours</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days} style={{ flexGrow: 0, flexShrink: 0 }}>
        {DAYS.map((d, i) => (
          <Pressable key={d} testID={`hh-day-${i}`} onPress={() => setDay(i)} style={[styles.chip, day === i && styles.chipOn]}>
            <Text style={[styles.chipText, day === i && styles.chipTextOn]}>{i === todayIdx() ? "Today" : d}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {isLoading ? <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing.xl }} /> : (
        <FlatList
          data={data ?? []}
          keyExtractor={(h) => h.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["3xl"] }}
          ListEmptyComponent={<Text style={styles.empty}>No happy-hour deals for this day yet. Venues add theirs from their page settings.</Text>}
          renderItem={({ item }) => (
            <Pressable testID={`hh-${item.id}`} onPress={() => router.push(`/venue/${item.venue_id}`)} style={styles.card}>
              {item.venue_image ? <Image source={item.venue_image} style={styles.img} contentFit="cover" /> : <View style={[styles.img, styles.ph]}><Text style={{ fontSize: 26 }}>🍹</Text></View>}
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.deal} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.venue} numberOfLines={1}>{item.venue_name} · {item.city}</Text>
                {item.from_listing ? <Text style={styles.time} numberOfLines={2}>{item.details}</Text> : (
                  <Text style={styles.time}>{fmtDays(item.days)} · {fmtTime(item.start)}–{fmtTime(item.end)}</Text>
                )}
                {!item.from_listing && item.details ? <Text style={styles.details} numberOfLines={2}>{item.details}</Text> : null}
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { color: colors.onSurface, fontSize: 22, fontWeight: "800" },
  days: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, alignItems: "center" },
  chip: { minHeight: 38, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, justifyContent: "center" },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontSize: 13, fontWeight: "700" },
  chipTextOn: { color: colors.onBrandPrimary },
  card: { flexDirection: "row", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  img: { width: 76, height: 76, borderRadius: radius.md },
  ph: { alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  deal: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  venue: { color: colors.brandPrimary, fontSize: 13, fontWeight: "700" },
  time: { color: colors.onSurfaceSecondary, fontSize: 13 },
  details: { color: colors.muted, fontSize: 12 },
  empty: { color: colors.muted, textAlign: "center", marginTop: spacing.xl },
});
