import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { Badges } from "./badges";
import { colors, spacing } from "./theme";

/** Event page: who invited you (from the promoter code) and their leaderboard badges. */
export function PromoterBadge({ code }: { code: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(code.trim().toUpperCase()), 400);
    return () => clearTimeout(t);
  }, [code]);
  const { data, isError } = useQuery({ queryKey: ["promoter-code", q], queryFn: () => api.promoterByCode(q), enabled: q.length >= 4, retry: false });
  if (q.length < 4) return null;
  if (isError) return <Text style={styles.muted} testID="promoter-unknown">No promoter with that code.</Text>;
  if (!data) return null;
  return (
    <Pressable testID="promoter-card" onPress={() => router.push(`/member/${data.user_id}`)} style={styles.row}>
      {data.photo_url ? <Image source={{ uri: data.photo_url }} style={styles.avatar} /> : null}
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.name}>Invited by {data.name}</Text>
        <Badges badges={data.badges.slice(0, 2)} testID="promoter-badges" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 44 },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  name: { color: colors.onSurface, fontSize: 14, fontWeight: "700" },
  muted: { color: colors.muted, fontSize: 13 },
});
