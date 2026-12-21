import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

/** Follow a venue to get a push when it posts a new party. */
export function FollowButton({ venueId }: { venueId: string }) {
  const qc = useQueryClient();
  const key = ["follow", venueId];
  const { data } = useQuery({ queryKey: key, queryFn: () => api.followState(venueId) });
  const toggle = useMutation({
    mutationFn: () => api.follow(venueId, !data?.following),
    onSuccess: (d) => { qc.setQueryData(key, d); qc.invalidateQueries({ queryKey: ["my-following"] }); },
  });
  if (!data) return null;
  const on = data.following;
  return (
    <Pressable testID="follow-venue" disabled={toggle.isPending} onPress={() => toggle.mutate()} style={[styles.btn, on && styles.on]}>
      {toggle.isPending ? <ActivityIndicator size="small" color={on ? colors.onBrandPrimary : colors.brandPrimary} />
        : <FeatherIcon name={on ? "check" : "bell"} size={16} color={on ? colors.onBrandPrimary : colors.brandPrimary} />}
      <Text style={[styles.text, on && { color: colors.onBrandPrimary }]}>
        {on ? "Following" : "Follow for new parties"}{data.followers ? ` · ${data.followers}` : ""}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44, paddingHorizontal: spacing.lg, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.brandPrimary, alignSelf: "flex-start" },
  on: { backgroundColor: colors.brandPrimary },
  text: { color: colors.brandPrimary, fontSize: 14, fontWeight: "800" },
});
