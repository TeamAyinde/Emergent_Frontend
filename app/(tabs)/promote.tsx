import { useMutation, useQuery } from "@tanstack/react-query";
import QRCode from "react-native-qrcode-svg";
import { useState } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { MyBadges } from "@/src/badges";
import { LinkStatsCard } from "@/src/link-stats-card";
import { PayoutsCard } from "@/src/payouts-card";
import { TallyCard } from "@/src/tally-card";
import { useAuth } from "@/src/auth-context";
import { LandingHero, LandingSection, PROMOTER_HERO, PROMOTER_WAYS, PromoterPitch } from "@/src/landing";
import { CopiedBanner, shareLink } from "@/src/share-link";
import { colors, fonts, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const WEB = process.env.EXPO_PUBLIC_WEB_URL
  ?? (Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "https://emergentapp.netlify.app");

/** Signed out: the promoter page. Signed in: the same page with one tap to switch on promoter tools, or the Studio. */
export default function Promote() {
  const { user } = useAuth();
  if (!user) return <PromoterPitch />;
  const tools = user.role === "promoter" || user.role === "venue_owner" || user.role === "admin";
  return tools ? <PromoterStudio /> : <BecomePromoter />;
}

function BecomePromoter() {
  const { refresh } = useAuth();
  const go = useMutation({ mutationFn: () => api.becomePromoter(), onSuccess: () => refresh() });
  return <PromoterPitch onBecome={() => go.mutate()} busy={go.isPending} error={go.error?.message} />;
}

function PromoterStudio() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const { data: stats, isLoading } = useQuery({ queryKey: ["promoter-stats"], queryFn: () => api.promoterStats() });
  const { data: board } = useQuery({ queryKey: ["leaderboard-monthly"], queryFn: () => api.monthlyLeaderboard() });
  const monthName = board ? new Date(`${board.month}-01T12:00:00Z`).toLocaleDateString("en", { month: "long" }) : "";
  const code = user?.referral_code ?? "—";
  const link = `${WEB}/sign-up?ref=${encodeURIComponent(code)}`;
  const first = user?.full_name?.split(" ")[0] ?? "there";
  const promoterOnly = user?.role === "promoter" || user?.role === "admin";

  async function onShare() {
    setNote("");
    const r = await shareLink(link, "Nocturne", `Join me on Nocturne. Use my code ${code} for member perks:`);
    if (r === "copied") setCopied(true);
    if (r === "failed") setNote(link);
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: insets.bottom + spacing["3xl"] }} testID="promoter-studio">
      <LandingHero
        image={PROMOTER_HERO}
        eyebrow="PROMOTER STUDIO"
        title="Bring the crowd. Get paid."
        text={`Hi ${first}. Share your code, bring your people, and watch it add up here.`}
      />
      <View style={styles.body}>
        {isLoading ? <ActivityIndicator color={colors.brandPrimary} /> : (
          <View style={styles.earnCard} testID="stat-earnings">
            <Text style={styles.kicker}>TOTAL EARNED</Text>
            <Text style={styles.earn}>${stats?.total_earnings?.toFixed(2) ?? "0.00"}</Text>
            <View style={styles.statsRow}>
              <Stat label="Tickets sold" value={`${stats?.tickets_sold ?? 0}`} testID="stat-tickets" />
              <Stat label="Checked in" value={`${stats?.guests_checked_in ?? 0}`} testID="stat-checkin" />
              <Stat label="Rank" value={stats?.rank ? `#${stats.rank}` : "—"} testID="stat-rank" />
            </View>
          </View>
        )}

        <View style={styles.codeCard}>
          <Text style={styles.kicker}>YOUR CODE</Text>
          <Text style={styles.code} testID="referral-code">{code}</Text>
          <View style={styles.qrBox}>
            <QRCode value={link} size={170} backgroundColor="#ffffff" color="#000000" />
          </View>
          <LuxButton testID="share-code-btn" label="Share my link" onPress={onShare}
            icon={<FeatherIcon name="share-2" color="#1A0A00" size={16} />} />
          <CopiedBanner show={copied} onHide={() => setCopied(false)} />
          {note ? <Text style={styles.muted} selectable>{note}</Text> : null}
          <Text style={styles.muted}>Guests type your code at sign-up or booking, or scan this QR on your flyers.</Text>
        </View>

        {promoterOnly ? <TallyCard /> : null}
        {user?.role === "promoter" ? <MyBadges /> : null}
        {promoterOnly ? <LinkStatsCard /> : null}
        {promoterOnly ? <PayoutsCard /> : null}

        <LandingSection title="How you make money" items={PROMOTER_WAYS} />

        <View style={{ gap: spacing.sm }}>
          <Text style={styles.h2}>{monthName ? `${monthName} leaderboard` : "Leaderboard"}</Text>
          <Text style={styles.muted} testID="leaderboard-bonus">
            Most guests this month wins a ${board?.bonus ?? 100} bonus, paid into their wallet.
          </Text>
          {board?.last_winner ? (
            <View style={styles.winner} testID="last-winner">
              <Text style={{ fontSize: 22 }}>🏆</Text>
              <Text style={styles.winnerText}>
                Last month: {board.last_winner.full_name} · {board.last_winner.guests} guests · won ${board.last_winner.bonus}
              </Text>
            </View>
          ) : null}
          {(board?.entries ?? []).length ? (board?.entries ?? []).map((item, index) => (
            <View key={item.user_id} style={styles.row} testID={`leaderboard-row-${index}`}>
              <Text style={[styles.rank, index < 3 && { color: colors.brandPrimary }]}>{index + 1}</Text>
              <Text style={styles.rowName} numberOfLines={1}>{item.full_name}</Text>
              <Text style={styles.rowEarn}>{item.guests} {item.guests === 1 ? "guest" : "guests"}</Text>
            </View>
          )) : <Text style={styles.empty}>No guests yet this month. Be the first.</Text>}
        </View>
      </View>
    </ScrollView>
  );
}

function Stat({ label, value, testID }: { label: string; value: string; testID: string }) {
  return (
    <View style={styles.stat} testID={testID}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  body: { padding: spacing.lg, gap: spacing.xl },
  kicker: { color: colors.brandPrimary, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 2 },
  earnCard: { gap: spacing.sm, padding: spacing.xl, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.brandPrimary },
  earn: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 56, letterSpacing: -1.2, lineHeight: 62 },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  stat: { flex: 1, padding: spacing.md, borderRadius: 14, backgroundColor: colors.surface, gap: 2 },
  statValue: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.6 },
  statLabel: { color: colors.muted, fontSize: 12 },
  codeCard: { alignItems: "center", gap: spacing.md, padding: spacing.xl, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  code: { color: colors.brandPrimary, fontFamily: fonts.black, fontSize: 40, letterSpacing: 2 },
  qrBox: { padding: spacing.md, backgroundColor: "#fff", borderRadius: radius.md },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: "center" },
  h2: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.6 },
  winner: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.brandPrimary },
  winnerText: { color: colors.onSurface, fontSize: 13, fontWeight: "600", flex: 1 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  rank: { color: colors.muted, fontFamily: fonts.black, fontSize: 20, width: 30 },
  rowName: { flex: 1, color: colors.onSurface, fontSize: 15, fontWeight: "600" },
  rowEarn: { color: colors.onSurface, fontSize: 15, fontWeight: "700" },
  empty: { color: colors.muted, paddingVertical: spacing.lg, textAlign: "center" },
});
