import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { DinnerRow, DinnerSettingsCard, s } from "@/src/dining";
import { colors, spacing } from "@/src/theme";

export default function HostDinners() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { data, refetch } = useQuery({ queryKey: ["host-dinners"], queryFn: api.hostDinners, refetchInterval: 60000 });
  const decide = useMutation({
    mutationFn: ({ id, st }: { id: string; st: "confirmed" | "declined" }) => api.decideDinner(id, st),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["host-dinners"] }),
    onError: () => refetch(),
  });
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="host-dinners-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Dinner reservations</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        <DinnerSettingsCard />
        <View style={[s.card, { marginTop: spacing.lg }]} testID="host-dinners">
          {data && !data.length ? <Text style={s.muted}>No upcoming reservations yet.</Text> : null}
          {data?.map((d) => (
            <DinnerRow key={d.id} d={d} actions={d.status === "requested" ? (
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <Pressable testID={`dinner-confirm-${d.id}`} disabled={decide.isPending} onPress={() => decide.mutate({ id: d.id, st: "confirmed" })} style={[s.btn, { flex: 1 }]}>
                  <Text style={s.btnText}>Confirm</Text>
                </Pressable>
                <Pressable testID={`dinner-decline-${d.id}`} disabled={decide.isPending} onPress={() => decide.mutate({ id: d.id, st: "declined" })} style={[s.ghost, { flex: 1 }]}>
                  <Text style={s.linkText}>Decline</Text>
                </Pressable>
              </View>
            ) : null} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: colors.onSurface, fontSize: 18, fontWeight: "800" },
});
