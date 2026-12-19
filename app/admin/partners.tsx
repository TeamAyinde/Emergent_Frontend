import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, PARTNER_LABELS } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";

export default function AdminPartners() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data, isLoading } = useQuery({
    queryKey: ["partners", "all"],
    queryFn: () => api.listPartners(),
    enabled: isAdmin,
  });

  if (!isAdmin) {
    return (
      <View style={[styles.root, styles.center]}>
        <Text style={styles.muted}>Admins only.</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="partners-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Luxe partners</Text>
        <Pressable testID="partners-add" onPress={() => router.push("/admin/partner-edit")} style={styles.iconBtn}>
          <FeatherIcon name="plus" size={20} color={colors.brandPrimary} />
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing["2xl"] }} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing["2xl"], gap: spacing.sm }}
          ListHeaderComponent={
            <Text style={[styles.muted, { marginBottom: spacing.sm }]}>
              {(data?.length ?? 0)} partners. Tap one to edit or remove it, or + to add a new one.
            </Text>
          }
          ListEmptyComponent={<Text style={[styles.muted, { textAlign: "center", marginTop: spacing.xl }]}>No partners yet. Tap + to add the first one.</Text>}
          renderItem={({ item }) => (
            <Pressable
              testID={`admin-partner-${item.id}`}
              onPress={() => router.push(`/admin/partner-edit?id=${item.id}`)}
              style={styles.row}
            >
              <Image source={{ uri: item.image_url }} style={styles.thumb} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.muted} numberOfLines={1}>
                  {PARTNER_LABELS[item.category] ?? item.category} · {item.city} · ${item.base_price}/{item.price_unit}
                </Text>
              </View>
              <FeatherIcon name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "700" },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center",
  },
  muted: { color: colors.muted, fontSize: 13 },
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
  },
  thumb: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary },
  name: { color: colors.onSurface, fontSize: 15, fontWeight: "700", marginBottom: 2 },
});
