import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, Venue } from "./api";
import { useAuth } from "./auth-context";
import { colors, radius, spacing } from "./theme";
import { LuxButton } from "./ui";

/** A listing Nocturne added from public info: members call to book; the business can claim the page. */
export function ListingClaimCard({ v }: { v: Venue }) {
  const router = useRouter();
  const { user } = useAuth();
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const claim = useMutation({ mutationFn: () => api.claimListing(v.id, note.trim()) });

  const isBusiness = user?.role === "venue_owner";
  return (
    <View style={styles.card} testID="listing-claim">
      <View style={styles.row}>
        <FeatherIcon name="briefcase" size={18} color={colors.brandPrimary} />
        <Text style={styles.title}>Own or manage {v.name}?</Text>
      </View>
      <Text style={styles.body}>
        Claim this page to post your events, take table and ticket bookings, and update photos and hours yourself.
      </Text>
      {claim.data || v.claim_pending ? (
        <Text style={styles.ok} testID="listing-claim-sent">
          {claim.data ? "Thanks — we'll confirm with the business and hand the page over, usually within a day." : "A claim for this page is being reviewed."}
        </Text>
      ) : !user ? (
        <LuxButton testID="listing-claim-signup" variant="secondary" label="Create a business account to claim"
          onPress={() => router.push("/(auth)/sign-up?role=venue_owner")} />
      ) : !isBusiness ? (
        <Text style={styles.muted}>Sign in with a business account to claim this page.</Text>
      ) : open ? (
        <>
          <TextInput
            testID="listing-claim-note"
            value={note}
            onChangeText={setNote}
            placeholder="Your role and a number we can reach you on (e.g. GM, 323-555-0100)"
            placeholderTextColor={colors.muted}
            multiline
            style={styles.input}
          />
          {claim.error ? <Text style={styles.err}>{claim.error instanceof Error ? claim.error.message : "Couldn't send"}</Text> : null}
          <LuxButton testID="listing-claim-send" label="Send claim" loading={claim.isPending} onPress={() => claim.mutate()} />
        </>
      ) : (
        <LuxButton testID="listing-claim-btn" variant="secondary" label="Claim this page" onPress={() => setOpen(true)} />
      )}
    </View>
  );
}

/** Bottom bar on a listing: call the business instead of paying through Nocturne. */
export function ListingCallBar({ v, bottom }: { v: Venue; bottom: number }) {
  if (!v.phone) return null;
  return (
    <View style={[styles.sticky, { paddingBottom: bottom }]}>
      <LuxButton testID="listing-call-btn" label={`Call ${v.name}`} onPress={() => {
        api.logVenueTap(v.id, "call");
        Linking.openURL(`tel:${v.phone!.replace(/[^+\d]/g, "")}`);
      }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { color: colors.onSurface, fontSize: 16, fontWeight: "800", flexShrink: 1 },
  body: { color: colors.onSurfaceSecondary, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 13 },
  ok: { color: colors.success, fontSize: 14 },
  err: { color: colors.error },
  input: {
    minHeight: 72, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, paddingVertical: 12, color: colors.onSurface, fontSize: 15, textAlignVertical: "top",
  },
  sticky: {
    position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md,
    backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border,
  },
});
