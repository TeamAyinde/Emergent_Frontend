import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { s } from "@/src/dining";
import { colors, spacing } from "@/src/theme";

/** Next-morning dinner review (opened from the reminder). Ratings feed the Restaurants board. */
export default function RateDinner() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const send = useMutation({
    mutationFn: () => api.reviewDinner(id!, stars, comment.trim()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-dinners"] }),
  });
  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.md }]}>
      <Pressable testID="rate-dinner-back" onPress={() => router.back()} style={styles.iconBtn}>
        <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
      </Pressable>
      <View style={[s.card, { margin: spacing.lg }]} testID="rate-dinner">
        <Text style={s.title}>How was dinner?</Text>
        {send.isSuccess ? (
          <>
            <Text style={s.text} testID="rate-dinner-done">Thank you! Your rating helps keep the Restaurants board trustworthy.</Text>
            <Pressable testID="rate-dinner-close" onPress={() => router.replace("/my-dinners")} style={s.btn}><Text style={s.btnText}>Done</Text></Pressable>
          </>
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: spacing.sm, justifyContent: "center" }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} testID={`rate-star-${n}`} onPress={() => setStars(n)} style={styles.star} hitSlop={4}>
                  <FeatherIcon name="star" size={32} color={n <= stars ? colors.brandPrimary : colors.muted} />
                </Pressable>
              ))}
            </View>
            <TextInput testID="rate-dinner-comment" value={comment} onChangeText={setComment} maxLength={500} multiline
              placeholder="Food, service, vibe… (optional)" placeholderTextColor={colors.muted} style={[s.input, { minHeight: 88 }]} />
            <Pressable testID="rate-dinner-send" disabled={!stars || send.isPending} onPress={() => send.mutate()} style={[s.btn, !stars && { opacity: 0.5 }]}>
              <Text style={s.btnText}>{send.isPending ? "Sending…" : "Send rating"}</Text>
            </Pressable>
            {send.error ? <Text style={s.err} testID="rate-dinner-error">{send.error.message}</Text> : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: spacing.md },
  star: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
});
