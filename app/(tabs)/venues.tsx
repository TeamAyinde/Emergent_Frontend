import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LuxeList } from "@/src/explore-lists";
import { colors, radius, spacing } from "@/src/theme";

/** Luxe tab: Nocturne's luxury services only (clubs, restaurants and bars live on Home). */
export default function Luxe() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ cat?: string; t?: string }>();
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.row}>
          <Text style={styles.title}>Luxe ✈️</Text>
          <Pressable testID="luxe-concierge-btn" onPress={() => router.push("/concierge-services")} style={styles.btn}>
            <Text style={{ fontSize: 14 }}>💬</Text>
            <Text style={styles.btnText}>Ask concierge</Text>
          </Pressable>
        </View>
        <Text style={styles.subtitle}>Private jets, yachts, exotic cars, chauffeurs, mansions, fine cuisine, private chefs and VIP security.</Text>
      </View>
      <LuxeList key={params.t ?? "luxe"} initialCat={typeof params.cat === "string" ? params.cat : undefined} />
      <View style={{ height: insets.bottom }} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: colors.onSurface, fontSize: 32, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandPrimary },
  btnText: { color: colors.brandPrimary, fontSize: 13, fontWeight: "800" },
});
