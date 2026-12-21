import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { Badges } from "@/src/badges";
import { colors, radius, spacing } from "@/src/theme";

/** Public member profile: photo, bio, gallery and (for promoters) monthly leaderboard badges. */
export default function Member() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: p, isLoading, isError } = useQuery({ queryKey: ["profile", id], queryFn: () => api.userProfile(id!), retry: false });

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="member-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
      </View>
      {isLoading ? <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing["2xl"] }} /> : null}
      {isError ? <Text style={[styles.muted, { textAlign: "center", marginTop: spacing["2xl"] }]}>{"This profile isn't available."}</Text> : null}
      {p ? (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, alignItems: "center", paddingBottom: insets.bottom + spacing["2xl"] }}>
          {p.photo_url ? <Image source={p.photo_url} style={styles.photo} contentFit="cover" testID="member-photo" />
            : <View style={[styles.photo, styles.initials]}><Text style={styles.initialsText}>{p.full_name.slice(0, 1).toUpperCase()}</Text></View>}
          <Text style={styles.name} testID="member-name">{p.full_name}</Text>
          <Text style={styles.muted}>{p.role === "promoter" ? "Promoter" : p.role === "venue_owner" ? "Venue host" : `${p.level.charAt(0).toUpperCase()}${p.level.slice(1)} member`}{p.city ? ` · ${p.city}` : ""}</Text>
          <Badges badges={p.badges ?? []} testID="member-badges" />
          {p.bio ? <Text style={styles.bio} testID="member-bio">{p.bio}</Text> : null}
          {p.instagram ? <Text style={styles.muted}>Instagram {p.instagram.startsWith("@") ? p.instagram : `@${p.instagram}`}</Text> : null}
          {p.gallery.length ? (
            <View style={styles.grid}>
              {p.gallery.map((u) => <Image key={u} source={u} style={styles.tile} contentFit="cover" />)}
            </View>
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  photo: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.surfaceSecondary },
  initials: { alignItems: "center", justifyContent: "center" },
  initialsText: { color: colors.brandPrimary, fontSize: 48, fontWeight: "800" },
  name: { color: colors.onSurface, fontSize: 24, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 14 },
  bio: { color: colors.onSurfaceSecondary, fontSize: 15, textAlign: "center", lineHeight: 22 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, justifyContent: "center" },
  tile: { width: 104, height: 104, borderRadius: radius.md },
});
