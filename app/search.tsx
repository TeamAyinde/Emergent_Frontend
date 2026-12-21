import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";

const TYPES = [["all", "All"], ["events", "Events"], ["venues", "Venues & restaurants"], ["luxe", "Luxe"]] as const;
const QUICK = ["Los Angeles", "Miami", "New York", "Las Vegas", "Paris", "CA", "USA", "France"];

type Row = { key: string; kind: "event" | "venue" | "luxe"; title: string; sub: string; image?: string; badge?: string | null; href: string };

/** Search events, venues and Luxe by keyword, narrowed by ZIP code, city, state or country. */
export default function Search() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [where, setWhere] = useState("");
  const [type, setType] = useState<(typeof TYPES)[number][0]>("all");
  const [debounced, setDebounced] = useState({ q: "", where: "" });
  useEffect(() => {
    const t = setTimeout(() => setDebounced({ q: q.trim(), where: where.trim() }), 300);
    return () => clearTimeout(t);
  }, [q, where]);
  const { data, isFetching } = useQuery({
    queryKey: ["search", debounced.q, debounced.where, type],
    queryFn: () => api.search(debounced.q, debounced.where, type),
  });
  const rows: Row[] = [
    ...(data?.events ?? []).map((e) => ({ key: `e-${e.id}`, kind: "event" as const, title: e.title, image: e.image_url, href: `/event/${e.id}`,
      sub: `${new Date(e.date).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })} · ${e.venue_name}${e.city ? ` · ${e.city}` : ""}` })),
    ...(data?.venues ?? []).map((v) => ({ key: `v-${v.id}`, kind: "venue" as const, title: v.name, image: v.image_url, href: `/venue/${v.id}`, badge: v.plan_badge,
      sub: [v.cuisine || v.category, [v.city, v.state, v.zip].filter(Boolean).join(", "), v.health_grade === "A" ? "Grade A" : null].filter(Boolean).join(" · ") })),
    ...(data?.luxe ?? []).map((p) => ({ key: `p-${p.id}`, kind: "luxe" as const, title: p.name, image: p.image_url, href: `/partner/${p.id}`,
      sub: [p.city, p.country, p.accolade].filter(Boolean).join(" · ") })),
  ];
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="search-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1, gap: spacing.sm }}>
          <View style={styles.input}>
            <FeatherIcon name="search" size={16} color={colors.muted} />
            <TextInput testID="search-q" value={q} onChangeText={setQ} placeholder="Parties, venues, sushi, rooftop…" placeholderTextColor={colors.muted}
              style={styles.inputText} autoFocus returnKeyType="search" />
          </View>
          <View style={styles.input}>
            <FeatherIcon name="map-pin" size={16} color={colors.muted} />
            <TextInput testID="search-where" value={where} onChangeText={setWhere} placeholder="ZIP code, city, state or country"
              placeholderTextColor={colors.muted} style={styles.inputText} autoCapitalize="words" returnKeyType="search" />
            {where ? (
              <Pressable testID="search-where-clear" onPress={() => setWhere("")} hitSlop={8}><FeatherIcon name="x" size={16} color={colors.muted} /></Pressable>
            ) : null}
          </View>
        </View>
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {TYPES.map(([k, label]) => (
            <Pressable key={k} testID={`search-type-${k}`} onPress={() => setType(k)} style={[styles.chip, type === k && styles.chipOn]}>
              <Text style={[styles.chipText, type === k && styles.chipTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {!where ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {QUICK.map((c) => (
              <Pressable key={c} testID={`search-quick-${c}`} onPress={() => setWhere(c)} style={styles.quick}>
                <Text style={styles.quickText}>{c}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing.xl }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={data ? <Text style={styles.count} testID="search-count">
          {rows.length} result{rows.length === 1 ? "" : "s"}{debounced.where ? ` in ${debounced.where}` : ""}{isFetching ? " · updating…" : ""}</Text> : undefined}
        ListEmptyComponent={data ? (
          <View style={{ alignItems: "center", gap: spacing.md }} testID="search-empty">
            <Text style={styles.empty}>
              {debounced.where ? `Nothing listed in ${debounced.where} yet — try a nearby city, the state, or search everywhere.` : "Nothing matches that yet — try another word."}
            </Text>
            {debounced.where ? (
              <Pressable testID="search-everywhere" onPress={() => setWhere("")} style={styles.quick}>
                <Text style={{ color: colors.brandPrimary, fontWeight: "700" }}>Search everywhere</Text>
              </Pressable>
            ) : null}
          </View>
        ) : undefined}
        renderItem={({ item }) => (
          <Pressable testID={`search-row-${item.key}`} onPress={() => router.push(item.href as never)} style={styles.row}>
            {item.image ? <Image source={{ uri: item.image }} style={styles.thumb} /> : <View style={styles.thumb} />}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.kind}>{item.kind === "event" ? "EVENT" : item.kind === "venue" ? "VENUE" : "LUXE"}{item.badge ? ` · ✦ ${item.badge.toUpperCase()}` : ""}</Text>
              <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.sub} numberOfLines={1}>{item.sub}</Text>
            </View>
            <FeatherIcon name="chevron-right" size={18} color={colors.muted} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  input: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44, borderRadius: radius.pill, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: spacing.md, backgroundColor: colors.surfaceSecondary },
  inputText: { flex: 1, color: colors.onSurface, fontSize: 15, paddingVertical: spacing.sm },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  chip: { minHeight: 40, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurface, fontWeight: "700", fontSize: 13 },
  chipTextOn: { color: colors.onBrandPrimary },
  quick: { minHeight: 36, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surfaceSecondary, justifyContent: "center" },
  quickText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  count: { color: colors.muted, fontSize: 12 },
  empty: { color: colors.muted, textAlign: "center", marginTop: spacing.xl },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.sm },
  thumb: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.surface },
  kind: { color: colors.brandPrimary, fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  title: { color: colors.onSurface, fontSize: 15, fontWeight: "800" },
  sub: { color: colors.muted, fontSize: 12 },
});
