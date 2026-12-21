import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, Share, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";

/** Wallet: share your welcome gift so up to 3 friends get one too. */
export function ShareGiftButton({ venueId, venueName }: { venueId: string; venueName: string }) {
  const [msg, setMsg] = useState("");
  const share = useMutation({
    mutationFn: () => api.giftInvite(venueId),
    onSuccess: async (r) => {
      if (!r.remaining) return setMsg("All 3 friend gifts claimed 🎉");
      const text = `I got a welcome gift at ${venueName} on Nocturne — here's one for you 🎁`;
      if (Platform.OS === "web") {
        await navigator.clipboard?.writeText(`${text} ${r.url}`).catch(() => {});
        setMsg(`Link copied · ${r.remaining} left`);
      } else {
        await Share.share(Platform.OS === "ios" ? { url: r.url, message: text } : { message: `${text} ${r.url}` });
        setMsg(`${r.remaining} gift${r.remaining === 1 ? "" : "s"} left`);
      }
    },
    onError: (e: Error) => setMsg(e.message),
  });
  return (
    <View style={{ alignItems: "flex-end" }}>
      <Pressable testID={`share-gift-${venueId}`} onPress={() => share.mutate()} disabled={share.isPending} style={styles.share} hitSlop={6}>
        <Text style={styles.shareText}>🎁 Share</Text>
      </Pressable>
      {msg ? <Text style={styles.small} testID={`share-gift-msg-${venueId}`}>{msg}</Text> : null}
    </View>
  );
}

/** Venue page opened from a gift link (?gift=CODE): claim the friend's gift in one tap. */
export function GiftClaim({ code, signedIn }: { code: string; signedIn: boolean }) {
  const qc = useQueryClient();
  const router = useRouter();
  const { data, error } = useQuery({ queryKey: ["gift", code], queryFn: () => api.giftInfo(code), retry: false });
  const claim = useMutation({
    mutationFn: () => api.claimGift(code),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["my-wallet"] }); qc.invalidateQueries({ queryKey: ["follow"] }); },
  });
  if (error) return <View style={styles.card}><Text style={styles.text}>This gift link isn&apos;t valid.</Text></View>;
  if (!data) return null;
  return (
    <View style={styles.card} testID="gift-claim">
      <Text style={styles.title}>🎁 {data.from_name} sent you a gift</Text>
      <Text style={styles.text}>
        {data.perk ? `Free ${data.perk} at ${data.venue_name} on your first visit.` : `${data.venue_name} isn't offering a welcome gift right now.`}
      </Text>
      {claim.isSuccess ? (
        <Pressable testID="gift-claim-done" onPress={() => router.push("/wallet")} style={styles.btn}>
          <Text style={styles.btnText}>In your wallet ✓ · View</Text>
        </Pressable>
      ) : data.perk && data.remaining > 0 ? (
        <Pressable testID="gift-claim-btn" disabled={claim.isPending} onPress={() => (signedIn ? claim.mutate() : router.push("/(auth)/welcome"))} style={styles.btn}>
          <Text style={styles.btnText}>{signedIn ? (claim.isPending ? "Claiming…" : "Claim & follow") : "Sign up to claim"}</Text>
        </Pressable>
      ) : data.perk ? <Text style={styles.small}>All the gifts on this link are taken.</Text> : null}
      {claim.error ? <Text style={[styles.small, { color: colors.error }]} testID="gift-claim-error">{claim.error.message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  share: { minHeight: 44, minWidth: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandPrimary, justifyContent: "center" },
  shareText: { color: colors.brandPrimary, fontWeight: "800", fontSize: 12 },
  small: { color: colors.muted, fontSize: 11, marginTop: 2 },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.brandPrimary },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  text: { color: colors.onSurface, fontSize: 14 },
  btn: { minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800" },
});
