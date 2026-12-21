import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, PARTNER_LABELS, type GoogleCheck } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, fonts, radius, spacing } from "@/src/theme";
import { AdminPickupsCard, GradeChecksCard } from "@/src/dining";
import { FadeIn, GlowCard, IconTile, SectionHead } from "@/src/motion";

export default function AdminDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [exportMsg, setExportMsg] = useState("");
  const googleCheck = useMutation({ mutationFn: api.adminGoogleCheck });
  const emailTest = useMutation({ mutationFn: () => api.adminEmailTest() });
  const isAdmin = user?.role === "admin";

  const { data: o } = useQuery({ queryKey: ["admin-overview"], queryFn: () => api.adminOverview(), enabled: isAdmin });
  const { data: bookings } = useQuery({ queryKey: ["admin-pb"], queryFn: () => api.adminPartnerBookings(), enabled: isAdmin });
  const { data: articles } = useQuery({ queryKey: ["admin-articles"], queryFn: () => api.adminArticles(), enabled: isAdmin });
  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: "confirmed" | "declined" }) => api.setPartnerBookingStatus(v.id, v.status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-pb"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });

  async function onExport() {
    setExportMsg("");
    try {
      const csv = await api.exportMembersCsv();
      const rows = Math.max(0, csv.trim().split("\n").length - 1);
      if (Platform.OS === "web") {
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "nocturne-members.csv";
        link.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ message: csv, title: "nocturne-members.csv" });
      }
      setExportMsg(`Exported ${rows} opted-in members.`);
    } catch (e) {
      setExportMsg(e instanceof Error ? e.message : "Export failed");
    }
  }

  if (!isAdmin) {
    return (
      <View style={[styles.root, styles.center]}>
        <Text style={styles.muted}>Admins only.</Text>
      </View>
    );
  }

  const r = o?.revenue;
  const go = (path: string) => () => router.push(path as never);
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing["3xl"], gap: spacing["2xl"] }}>
        <View style={styles.pad}>
          <Pressable testID="admin-back" onPress={() => router.back()} style={styles.iconBtn}>
            <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.display}>admin</Text>
          <Text style={styles.sub}>run Nocturne: money, members, listings and requests</Text>
        </View>

        {!o ? <ActivityIndicator color={colors.brandPrimary} /> : (
          <View style={[styles.pad, { gap: spacing.md }]}>
            <GlowCard tint="gold"><View testID="admin-revenue" style={{ gap: spacing.xs }}>
              <Text style={styles.kicker}>PLATFORM REVENUE</Text>
              <Text style={styles.big}>{money(o.revenue_total)}</Text>
              <RevRow label="Ticket fees (after promoters)" v={r!.ticket_fees} />
              <RevRow label="Reservation fees" v={r!.reservation_fees} />
              <RevRow label="Luxe concierge fees" v={r!.partner_fees} />
              <RevRow label="Withdrawal fees" v={r!.withdrawal_fees} />
              <RevRow label="Membership MRR (est.)" v={r!.membership_mrr_estimate} />
            </View></GlowCard>
            <FadeIn index={1} style={styles.statsRow}>
              <Stat label="members" value={`${o.members_total}`} testID="admin-members" />
              <Stat label="opted in" value={`${o.members_opted_in}`} testID="admin-optedin" />
              <Stat label="pending" value={`${o.pending_partner_requests}`} testID="admin-pending" hot={o.pending_partner_requests > 0} />
            </FadeIn>
            <FadeIn index={2} style={styles.statsRow}>
              <Stat label="bronze" value={`${o.members_by_level.bronze}`} testID="admin-bronze" color="#CD7F32" />
              <Stat label="silver" value={`${o.members_by_level.silver}`} testID="admin-silver" color="#C9CDD3" />
              <Stat label="gold" value={`${o.members_by_level.gold}`} testID="admin-gold" color={colors.brandPrimary} />
            </FadeIn>
          </View>
        )}

        <Group title="needs you" sub="answer these first">
          <IconTile icon="message-circle" tint="gold" index={1} title="Concierge inbox" sub="member chats" onPress={go("/admin/inbox")} testID="admin-inbox-btn" />
          <IconTile icon="shield" tint="violet" index={2} title="Requests" sub="concierge: security, chefs, tables" onPress={go("/admin/concierge-requests")} testID="admin-cr-btn" />
          <IconTile icon="check-circle" tint="mint" index={3} title="Listing claims" sub="approve businesses" onPress={go("/admin/claims")} testID="admin-claims-btn" />
          <IconTile icon="flag" tint="coral" index={0} title="Problem reports" sub="from guests" onPress={go("/admin/reports")} testID="admin-reports-btn" />
        </Group>
        <View style={[styles.pad, { gap: spacing.md }]}>
          <GradeChecksCard />
          <AdminPickupsCard />
        </View>

        <Group title="listings & growth" sub="get every business on Nocturne">
          <IconTile icon="download" tint="sky" index={1} title="Add listings" sub="venues & Luxe from a list" onPress={go("/admin/import-listings")} testID="admin-import-btn" />
          <IconTile icon="phone-call" tint="rose" index={2} title="Leads" sub="calls we sent each business" onPress={go("/admin/leads")} testID="admin-leads-btn" />
          <IconTile icon="send" tint="violet" index={3} title="Luxe partners" sub="add, edit, set prices" onPress={go("/admin/partners")} testID="admin-partners-btn" />
          <IconTile icon="calendar" tint="gold" index={0} title="All events" sub="Host Studio" onPress={go("/host")} testID="admin-host-btn" />
        </Group>

        <Group title="money" sub="payouts and member data">
          <IconTile icon="credit-card" tint="mint" index={1} title="Payouts" sub="venues & promoters" onPress={go("/admin/payouts")} testID="admin-payouts-btn" />
          <IconTile icon="upload" tint="sky" index={2} title="Export members" sub={exportMsg || "opted-in list as CSV"} onPress={onExport} testID="export-members-btn" />
          <IconTile icon="mail" tint="rose" index={3} title={emailTest.isPending ? "Sending…" : "Test email"} sub="check email is working" onPress={() => emailTest.mutate()} testID="admin-email-test" />
          <IconTile icon="log-in" tint="sky" index={3} title={googleCheck.isPending ? "Checking…" : "Google sign-in"} sub="check setup & recent failures" onPress={() => googleCheck.mutate()} testID="admin-google-check" />
        </Group>
        {emailTest.data ? (
          <Text style={[styles.pad, { color: emailTest.data.ok ? colors.success : colors.error, fontSize: 13 }]} selectable testID="email-test-result">
            {emailTest.data.ok ? `Sent to ${emailTest.data.to} from ${emailTest.data.from} ✓ — check the inbox (and spam).`
              : `Email isn't working: ${emailTest.data.reason} (sending from: ${emailTest.data.from})`}
          </Text>
        ) : null}
        {googleCheck.data ? <View style={styles.pad}><GoogleCheckCard data={googleCheck.data} /></View> : null}
        {googleCheck.error ? <Text style={[styles.pad, { color: colors.error }]}>{googleCheck.error.message}</Text> : null}
        {exportMsg ? <Text testID="export-msg" style={[styles.pad, styles.okText]}>{exportMsg}</Text> : null}

        <View style={[styles.pad, { gap: spacing.md }]}>
          <View style={styles.headRow}>
            <View style={{ flex: 1 }}><SectionHead title="journal" sub="stories on Home" /></View>
            <Pressable testID="new-article-btn" onPress={go("/admin/compose")} style={styles.white}>
              <FeatherIcon name="edit-3" size={14} color="#0B0B0D" />
              <Text style={styles.whiteText}>New issue</Text>
            </Pressable>
          </View>
          {(articles ?? []).length === 0 ? <Text style={styles.muted}>No issues yet.</Text> : null}
          {(articles ?? []).map((a) => (
            <Pressable key={a.id} testID={`admin-article-${a.id}`} onPress={go(`/admin/compose?id=${a.id}`)} style={styles.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{a.title}</Text>
                <Text style={styles.rowSub}>{a.category} · {new Date(a.created_at).toLocaleDateString()}</Text>
              </View>
              <Text style={[styles.pill, a.published ? styles.pillOk : styles.pillDraft]}>{a.published ? "LIVE" : "DRAFT"}</Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.pad, { gap: spacing.md }]}>
          <SectionHead title="luxe bookings" sub="requests from members" />
          {(bookings ?? []).length === 0 ? <Text style={styles.muted}>No requests yet.</Text> : null}
          {(bookings ?? []).map((b) => (
            <FadeIn key={b.id}><View style={styles.bookingCard} testID={`admin-booking-${b.id}`}>
              <View style={styles.headRow}>
                <Text style={[styles.rowTitle, { flex: 1 }]}>{b.partner_name}</Text>
                {b.status !== "requested" ? (
                  <Text style={[styles.pill, b.status === "confirmed" ? styles.pillOk : styles.pillDraft]}>{b.status.toUpperCase()}</Text>
                ) : null}
              </View>
              <Text style={styles.rowSub}>
                {PARTNER_LABELS[b.category] ?? b.category} · {b.user_name} · {new Date(b.date).toLocaleDateString()} · {b.units} {b.price_unit}(s) · {b.guests} guests
              </Text>
              <Text style={styles.rowSub}>Total {money(b.total)} · your fee {money(b.platform_fee)}</Text>
              {b.notes ? <Text style={styles.rowSub}>“{b.notes}”</Text> : null}
              {b.status === "requested" ? (
                <View style={styles.actions}>
                  <Pressable testID={`confirm-${b.id}`} onPress={() => setStatus.mutate({ id: b.id, status: "confirmed" })} style={[styles.actBtn, { backgroundColor: colors.onSurface }]}>
                    <Text style={[styles.actText, { color: "#0B0B0D" }]}>Confirm</Text>
                  </Pressable>
                  <Pressable testID={`decline-${b.id}`} onPress={() => setStatus.mutate({ id: b.id, status: "declined" })} style={[styles.actBtn, { borderWidth: 1, borderColor: colors.border }]}>
                    <Text style={styles.actText}>Decline</Text>
                  </Pressable>
                </View>
              ) : null}
            </View></FadeIn>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const REASONS: Record<string, string> = {
  token_exchange: "Google refused the sign-in code — usually the redirect URI in Google Cloud doesn't match, or the client secret is wrong",
  denied: "The person cancelled on Google's screen (or the app is still in Testing mode and they're not a test user)",
  state_expired: "They took longer than 10 minutes, or opened an old sign-in link",
  redirect_not_allowed: "The website address isn't in CORS_ORIGINS on Railway",
  not_configured: "Google keys or PUBLIC_API_URL are missing on Railway",
  email_unverified: "The Google account has no verified email",
  network: "The server couldn't reach Google",
  google_error: "Google returned an error",
};

function GoogleCheckCard({ data }: { data: GoogleCheck }) {
  return (
    <GlowCard tint={data.ok ? "mint" : "coral"}>
      <View testID="google-check-result" style={{ gap: spacing.sm }}>
        <Text style={styles.rowTitle}>{data.ok ? "Google sign-in is set up ✓" : "Google sign-in needs fixing"}</Text>
        {data.problems.map((p) => <Text key={p} style={[styles.rowSub, { color: colors.error }]}>• {p}</Text>)}
        <Text style={styles.rowSub}>In Google Cloud → Credentials → your Web client, “Authorized redirect URIs” must contain exactly:</Text>
        <Text selectable style={styles.code}>{data.callback_url || "(set PUBLIC_API_URL first)"}</Text>
        <Text style={styles.rowSub}>Client ID ends with: {data.client_id_end || "—"} · Website: {data.web_origin}</Text>
        <Text style={[styles.rowTitle, { fontSize: 15, marginTop: spacing.sm }]}>Recent failures</Text>
        {data.recent_failures.length === 0 ? <Text style={styles.rowSub}>None in the last two weeks.</Text> : null}
        {data.recent_failures.map((f, i) => (
          <Text key={i} style={styles.rowSub} selectable>
            {new Date(f.at).toLocaleString()} — {REASONS[f.reason] ?? f.reason}{f.detail ? ` (${f.detail.slice(0, 140)})` : ""}
          </Text>
        ))}
      </View>
    </GlowCard>
  );
}

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Group({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.pad}><SectionHead title={title} sub={sub} /></View>
      <View style={[styles.pad, styles.grid]}>{children}</View>
    </View>
  );
}


function RevRow({ label, v }: { label: string; v: number }) {
  return (
    <View style={styles.revRow}>
      <Text style={styles.revLabel}>{label}</Text>
      <Text style={styles.revValue}>{money(v)}</Text>
    </View>
  );
}
function Stat({ label, value, testID, color, hot }: { label: string; value: string; testID: string; color?: string; hot?: boolean }) {
  return (
    <View style={[styles.stat, hot && { borderColor: colors.brandPrimary }]} testID={testID}>
      <Text style={[styles.statValue, color ? { color } : null]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  pad: { paddingHorizontal: spacing.lg },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center", marginBottom: spacing.lg },
  display: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 52, letterSpacing: -1.2, lineHeight: 56 },
  h2: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 28, letterSpacing: -0.8, lineHeight: 32 },
  sub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15 },
  kicker: { color: colors.brandPrimary, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 2 },
  revCard: { backgroundColor: colors.surfaceSecondary, borderRadius: 22, padding: spacing.xl, borderWidth: 1, borderColor: colors.brandPrimary, gap: spacing.xs },
  big: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 52, letterSpacing: -1.2, lineHeight: 58, marginBottom: spacing.sm },
  revRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  revLabel: { color: colors.muted, fontSize: 14 },
  revValue: { color: colors.onSurface, fontSize: 14, fontWeight: "700" },
  statsRow: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: 16, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: 2 },
  statValue: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 28, letterSpacing: -0.8 },
  statLabel: { color: colors.muted, fontFamily: fonts.medium, fontSize: 13 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tile: { width: "48.8%", flexGrow: 1, minHeight: 118, justifyContent: "space-between", padding: spacing.md, borderRadius: 18, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  tileEmoji: { fontSize: 28 },
  tileTitle: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 16, letterSpacing: -0.3 },
  tileSub: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  headRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  white: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.onSurface, paddingHorizontal: spacing.lg, height: 42, borderRadius: 999 },
  whiteText: { color: "#0B0B0D", fontFamily: fonts.bold, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  okText: { color: colors.success, fontSize: 13 },
  listRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 16 },
  rowSub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  pill: { fontSize: 10, fontWeight: "800", letterSpacing: 1, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, overflow: "hidden" },
  pillOk: { backgroundColor: colors.success, color: colors.onSuccess },
  pillDraft: { backgroundColor: colors.surfaceTertiary, color: colors.onSurfaceTertiary },
  code: { color: colors.onSurface, fontFamily: "monospace", fontSize: 12, backgroundColor: colors.surface, padding: spacing.sm, borderRadius: 8 },
  bookingCard: { padding: spacing.lg, borderRadius: 18, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, gap: 4 },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  actBtn: { flex: 1, height: 46, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  actText: { color: colors.onSurface, fontFamily: fonts.bold },
});
