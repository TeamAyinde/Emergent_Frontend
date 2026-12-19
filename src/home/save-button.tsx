import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useMemo } from "react";
import { Platform, Pressable, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from "react-native-reanimated";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "../api";
import { useAuth } from "../auth-context";
import { useRequireSignIn } from "../sign-in-prompt";
import { colors } from "../theme";

const KEY = ["saved-events"];

/** The member's saved parties + a toggle (visitors are asked to sign in). */
export function useSaved() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const requireSignIn = useRequireSignIn();
  const { data } = useQuery({ queryKey: KEY, queryFn: api.savedEvents, enabled: !!user });
  const ids = useMemo(() => new Set(data?.event_ids ?? []), [data]);
  const save = useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) => api.saveEvent(id, saved),
    onMutate: ({ id, saved }) => {
      qc.setQueryData<{ event_ids: string[] }>(KEY, (old) => {
        const rest = (old?.event_ids ?? []).filter((e) => e !== id);
        return { event_ids: saved ? [id, ...rest] : rest };
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
  const toggle = (id: string) => {
    if (!user) return requireSignIn();
    save.mutate({ id, saved: !ids.has(id) });
  };
  return { ids, toggle };
}

export function SaveButton({ eventId, saved, onToggle }: { eventId: string; saved: boolean; onToggle: (id: string) => void }) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      testID={`save-${eventId}`}
      accessibilityLabel={saved ? "Remove from saved" : "Save party"}
      hitSlop={6}
      onPress={() => {
        scale.value = withSequence(withSpring(1.3), withSpring(1));
        if (Platform.OS !== "web") Haptics.selectionAsync();
        onToggle(eventId);
      }}
    >
      <Animated.View style={[styles.btn, saved && styles.on, anim]}>
        <FeatherIcon name="heart" size={16} color={saved ? colors.onBrandSecondary : colors.onSurface} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(9,9,11,0.65)", borderWidth: 1, borderColor: colors.borderStrong,
  },
  on: { backgroundColor: colors.brandSecondary, borderColor: colors.brandSecondary },
});
