import { useQuery } from "@tanstack/react-query";
import { useRouter, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AboutNocturne } from "@/src/landing";
import { Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { openLegal } from "@/src/legal";
import { DeleteAccountRow } from "@/src/delete-account";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, fonts, radius, spacing } from "@/src/theme";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { LuxButton } from "@/src/ui";
import { Level, LEVEL_INFO } from "@/src/levels";
import { InviteRow } from "@/src/invite-row";
import { FadeIn, IconTile, PressScale, SectionHead, type Tint } from "@/src/motion";
import type { ComponentProps } from "react";

const TIER_LABELS: Record<string, string> = {
  free_girl: "LADIES FREE",
  trial_male: "7 DAYS · $1",
  member: "MEMBER",
  premium: "PREMIUM",
  venue: "VENUE PARTNER",
  corporate: "CORPORATE",
};

/** Signed out: the Nocturne landing page (what the app is, membership, how to join). */
export default function Profile() {
  const { user } = useAuth();
  return user ? <MyProfile /> : <AboutNocturne />;
}

function MyProfile() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut, refresh } = useAuth();
  const balance = user?.wallet_balance ?? 0;
  const canWithdraw = balance > 2;
  const isStaff = user?.role === "promoter" || user?.role === "venue_owner" || user?.role === "admin";
  const lvl = (user?.level ?? "bronze") as Level;
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const { data: tickets } = useQuery({ queryKey: ["mine-tickets"], queryFn: () => api.myTickets() });
  const { data: duty } = useQuery({ queryKey: ["door-duty"], queryFn: api.doorDuty });
  const { data: reservations } = useQuery({
    queryKey: ["mine-reservations"],
    queryFn: () => api.myReservations(),
  });
  const { data: luxe } = useQuery({ queryKey: ["mine-partner-bookings"], queryFn: () => api.myPartnerBookings() });
  const { data: myTables } = useQuery({ queryKey: ["mine-tables"], queryFn: () => api.myTables() });
  const { data: myReqs } = useQuery({ queryKey: ["mine-requests"], queryFn: () => api.myRequests() });
  const pendingReqs = (myReqs ?? []).filter((r) => r.status !== "approved");
  const [optBusy, setOptBusy] = useState(false);
  async function toggleOptIn(v: boolean) {
    setOptBusy(true);
    try {
      await api.updatePrefs(v);
      await refresh();
    } finally {
      setOptBusy(false);
    }
  }

  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function onWithdraw() {
    try {
      const res = await api.withdraw(user?.wallet_balance ?? 0);
      await refresh();
      setMsg({
        ok: true,
        text: res.status === "paid"
          ? `$${res.net.toFixed(2)} sent to your bank (fee $${res.fee.toFixed(2)}). It lands in 1–3 business days.`
          : `Payout of $${res.net.toFixed(2)} requested (fee $${res.fee.toFixed(2)}). Link your bank under Bank payouts for automatic transfers.`,
      });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Try again" });
    }
  }

  const upcoming = (tickets ?? []).filter((t) => !t.checked_in && t.status !== "cancelled" && t.status !== "refunded" && new Date(t.event_date) > new Date()).length;
  const go = (path: string) => () => router.push(path as never);
  const tiles: { icon: ComponentProps<typeof IconTile>["icon"]; tint: Tint; title: string; sub: string; path: string; testID: string; show?: boolean }[] = [
    { icon: "gift", tint: "rose", title: "Rewards wallet", sub: "free entries & birthday perks", path: "/wallet", testID: "wallet-btn" },
    { icon: "coffee", tint: "gold", title: "Dining & pickups", sub: "dinners and pastry orders", path: "/my-dinners", testID: "my-dinners-btn" },
    { icon: "heart", tint: "coral", title: "Gifts", sub: "gift Silver or Gold, redeem a code", path: "/gifts", testID: "gifts-btn" },
    { icon: "message-circle", tint: "violet", title: "Concierge", sub: "jets, villas, tables — just ask", path: "/concierge", testID: "concierge-btn" },
    { icon: "bell", tint: "sky", title: "Notifications", sub: "alerts and emails you get", path: "/email-settings", testID: "email-prefs-btn" },
    { icon: "maximize", tint: "mint", title: "Door duty", sub: duty?.venues.length ? `scan at ${duty.venues.join(", ")}` : "", path: "/door", testID: "door-duty-btn", show: !!duty?.venues.length },
    { icon: "calendar", tint: "gold", title: "Host Studio", sub: "your events and venues", path: "/host", testID: "host-studio-btn", show: user?.role === "venue_owner" || user?.role === "admin" },
    { icon: "briefcase", tint: "mint", title: "Bank payouts", sub: "send earnings to your bank", path: "/payout-settings", testID: "bank-payouts-btn", show: isStaff && user?.role !== "admin" },
    { icon: "bar-chart-2", tint: "sky", title: "Admin", sub: "run Nocturne", path: "/admin", testID: "admin-dashboard-btn", show: user?.role === "admin" },
  ];

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing["3xl"], paddingHorizontal: spacing.lg, gap: spacing["2xl"] }}>
        {/* Identity */}
        <View style={{ gap: spacing.lg }}>
          <View style={styles.idRow}>
            {user?.photo_url ? (
              <Image source={{ uri: user.photo_url }} style={[styles.avatar, { borderColor: LEVEL_INFO[lvl].color }]} contentFit="cover" />
            ) : (
              <View style={[styles.avatar, { borderColor: LEVEL_INFO[lvl].color }]}>
                <Text style={styles.avatarText}>{user?.full_name?.[0]?.toUpperCase() ?? "N"}</Text>
              </View>
            )}
            <Pressable testID="edit-profile-btn" onPress={go("/edit-profile")} style={styles.ghostPill}>
              <FeatherIcon name="edit-2" size={14} color={colors.onSurface} />
              <Text style={styles.ghostText}>Edit profile</Text>
            </Pressable>
          </View>
          <View style={{ gap: 4 }}>
            <Text style={styles.name} testID="profile-name" numberOfLines={2}>{user?.full_name}</Text>
            <Text style={styles.email}>{user?.email}{user?.city ? ` · ${user.city}` : ""}</Text>
            {user?.bio ? <Text style={styles.bio} numberOfLines={3}>{user.bio}</Text> : null}
            {user?.ladies ? <Text style={styles.email}>Ladies&apos; access on</Text> : null}
          </View>
          <FadeIn index={1} style={styles.statsRow}>
            <Pressable testID="rewards-btn" onPress={go("/rewards")} style={styles.stat}>
              <Text style={styles.statValue} testID="profile-points">{(user?.points ?? 0).toLocaleString("en-US")}</Text>
              <Text style={styles.statLabel}>points</Text>
            </Pressable>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{upcoming}</Text>
              <Text style={styles.statLabel}>upcoming</Text>
            </View>
            <Pressable testID="perks-btn" onPress={go("/perks")} style={styles.stat}>
              <Text style={styles.statValue}>{(user?.credit_balance ?? 0) > 0 ? `$${user!.credit_balance.toFixed(0)}` : "🎟️"}</Text>
              <Text style={styles.statLabel}>{(user?.credit_balance ?? 0) > 0 ? "credit" : "perks"}</Text>
            </Pressable>
          </FadeIn>
        </View>

        {/* Membership card */}
        <FadeIn index={2}><PressScale testID="profile-level-badge" onPress={go("/membership")}>
          <LinearGradient colors={[LEVEL_INFO[lvl].color + "55", colors.surfaceSecondary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[styles.levelCard, { borderColor: LEVEL_INFO[lvl].color }]}>
            <Text style={[styles.kicker, { color: LEVEL_INFO[lvl].color }]}>
              MEMBERSHIP{TIER_LABELS[user?.membership_tier ?? ""] && user?.membership_tier !== "member" && lvl === "bronze" ? ` · ${TIER_LABELS[user?.membership_tier ?? ""]}` : ""}
            </Text>
            <Text style={styles.levelName}>{LEVEL_INFO[lvl].label.toLowerCase()}</Text>
            {user?.gift_level && user?.gift_until ? (
              <Text style={styles.giftLine} testID="profile-gift-status">
                🎁 Gifted {LEVEL_INFO[user.gift_level as Level].label} until{" "}
                {new Date(user.gift_until).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
              </Text>
            ) : null}
            {user?.role === "guest" || user?.role === "promoter" ? (
              <Pressable testID="manage-membership-btn" onPress={go("/membership")} style={styles.whitePill}>
                <Text style={styles.whiteText}>{lvl === "gold" ? "Manage or cancel" : lvl === "silver" ? "Upgrade or cancel" : "Upgrade membership"}</Text>
                <FeatherIcon name="arrow-right" size={14} color="#0B0B0D" />
              </Pressable>
            ) : null}
          </LinearGradient>
        </PressScale></FadeIn>

        {isStaff ? (
          <FadeIn index={3}><View style={styles.wallet}>
            <Text style={styles.kicker}>WALLET BALANCE</Text>
            <Text style={styles.walletValue} testID="wallet-balance">${(user?.wallet_balance ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
            <Text style={styles.statLabel}>{canWithdraw ? "$2 fee per withdrawal" : "Earn over $2 to withdraw"}</Text>
            <LuxButton testID="withdraw-btn" label="Withdraw" onPress={onWithdraw} disabled={!canWithdraw} style={{ marginTop: spacing.md }} />
            {msg ? <Text testID="withdraw-msg" style={{ color: msg.ok ? colors.success : colors.error, fontSize: 13, marginTop: spacing.sm }}>{msg.text}</Text> : null}
          </View></FadeIn>
        ) : null}

        <InviteRow />

        {/* Your nights */}
        <Section title="your tickets" sub="tap one to show it at the door">
          {(tickets ?? []).length === 0 ? <Empty text="No tickets yet. Browse events to grab one." /> : null}
          {(tickets ?? []).map((item) => {
            const done = item.checked_in || item.status === "cancelled" || item.status === "refunded";
            const d = new Date(item.event_date);
            return (
              <FadeIn key={item.id}><PressScale testID={`ticket-row-${item.id}`} onPress={go(`/ticket/${item.id}`)} style={styles.ticket}>
                <View style={[styles.dateBox, done && { opacity: 0.5 }]}>
                  <Text style={styles.dateMon}>{d.toLocaleDateString("en", { month: "short" }).toUpperCase()}</Text>
                  <Text style={styles.dateDay}>{d.getDate()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{item.event_title}</Text>
                  <Text style={styles.rowSub} numberOfLines={1}>{item.venue_name}{item.tier_name ? ` · ${item.tier_name}` : ""}</Text>
                </View>
                <Text style={[styles.pill, done ? styles.pillMuted : styles.pillLive]}>
                  {item.status === "cancelled" || item.status === "refunded" ? "CANCELLED" : item.checked_in ? "USED" : "LIVE"}
                </Text>
              </PressScale></FadeIn>
            );
          })}
        </Section>

        <Section title="reservations" sub="dinners and venue bookings">
          {(reservations ?? []).length === 0 ? <Empty text="No reservations yet." /> : null}
          {(reservations ?? []).map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.venue_name}</Text>
                <Text style={styles.rowSub}>
                  {new Date(item.date).toLocaleDateString()} · party of {item.party_size} · {item.service_type}{item.status !== "confirmed" ? ` · ${item.status}` : ""}
                </Text>
              </View>
              <Text style={styles.rowPrice}>${item.total.toFixed(0)}</Text>
              {item.status === "confirmed" && new Date(item.date) > new Date() ? (
                <Pressable testID={`cancel-res-${item.id}`} onPress={go(`/cancel-order?kind=reservation&id=${item.id}`)} hitSlop={6} style={styles.boxBtn}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </Section>

        <Section title="tables & requests" sub="bottle service and guest list approvals">
          {(myTables ?? []).length === 0 && pendingReqs.length === 0 ? <Empty text="No table bookings or pending requests." /> : null}
          {(myTables ?? []).map((t) => (
            <View key={t.id} style={styles.card} testID={`my-table-${t.id}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{t.event_title} · {t.table_id}</Text>
                <Text style={styles.rowSub}>{t.section} · party of {t.party_size} · ${t.total.toFixed(0)}{t.status !== "confirmed" ? ` · ${t.status}` : ""}</Text>
              </View>
              {new Date(t.event_date) > new Date() && t.status === "confirmed" ? (
                <Pressable testID={`cancel-table-${t.id}`} onPress={go(`/cancel-order?kind=table&id=${t.id}`)} hitSlop={6} style={styles.boxBtn}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              ) : null}
              {new Date(t.event_date) > new Date() && !["cancelled", "refunded"].includes(t.status) ? (
                <Pressable testID={`party-box-btn-${t.id}`} onPress={go(`/party-box/${t.id}`)} hitSlop={6} style={styles.boxBtn}>
                  <Text style={styles.boxText}>🎉 Party box</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
          {pendingReqs.map((r) => (
            <View key={r.id} style={styles.card} testID={`my-request-${r.id}`}>
              <Text style={{ fontSize: 20 }}>⏳</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{r.event_title}</Text>
                <Text style={styles.rowSub}>{r.status === "declined" ? "Declined by host" : r.kind === "waitlist" ? "On the waitlist" : "Waiting for host approval"}</Text>
              </View>
            </View>
          ))}
        </Section>

        <Section title="luxe requests" sub="cars, yachts, jets, villas and chefs">
          {(luxe ?? []).length === 0 ? <Empty text="No Luxe requests yet." /> : null}
          {(luxe ?? []).map((b) => (
            <View key={b.id} style={styles.card} testID={`luxe-row-${b.id}`}>
              <Text style={{ fontSize: 20 }}>✨</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={1}>{b.partner_name}</Text>
                <Text style={styles.rowSub}>{new Date(b.date).toLocaleDateString()} · ${b.total.toFixed(0)}</Text>
              </View>
              <Text style={[styles.pill, b.status === "confirmed" ? styles.pillLive : styles.pillMuted]}>{b.status.toUpperCase()}</Text>
            </View>
          ))}
        </Section>

        {/* Shortcuts */}
        <Section title="more" sub="everything else in your account">
          <View style={styles.grid}>
            {tiles.filter((t) => t.show !== false).map((t, i) => (
              <IconTile key={t.testID} testID={t.testID} icon={t.icon} tint={t.tint} title={t.title} sub={t.sub} onPress={go(t.path)} index={i % 4} />
            ))}
          </View>
        </Section>

        {/* Settings */}
        <Section title="settings" sub="emails, help and privacy">
          <View style={styles.settings}>
            <View style={styles.setRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Journal & member deals emails</Text>
                <Text style={styles.rowSub}>Nightlife, travel and luxury news plus invites.</Text>
              </View>
              <Switch testID="marketing-optin-switch" value={!!user?.marketing_opt_in} disabled={optBusy} onValueChange={toggleOptIn}
                trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} />
            </View>
            <SetLink testID="help-support-btn" label="Help & support" sub="Report a problem · FAQ" onPress={go("/support")} />
            <SetLink testID="privacy-policy-btn" label="Privacy policy" onPress={() => openLegal("privacy")} external />
          </View>
          <Pressable testID="logout-btn" onPress={signOut} style={styles.logout}>
            <FeatherIcon name="log-out" size={16} color={colors.onSurface} />
            <Text style={styles.logoutText}>Sign out</Text>
          </Pressable>
          <DeleteAccountRow />
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <SectionHead title={title} sub={sub} />
      {children}
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return <Text style={styles.empty}>{text}</Text>;
}

function SetLink({ label, sub, onPress, testID, external }: { label: string; sub?: string; onPress: () => void; testID: string; external?: boolean }) {
  return (
    <Pressable testID={testID} onPress={onPress} style={[styles.setRow, styles.setBorder]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{label}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      <FeatherIcon name={external ? "external-link" : "chevron-right"} size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  idRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.surfaceSecondary, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 42 },
  ghostPill: { flexDirection: "row", alignItems: "center", gap: 6, height: 42, paddingHorizontal: spacing.lg, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  ghostText: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 14 },
  name: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 40, letterSpacing: -0.9, lineHeight: 44 },
  email: { color: colors.muted, fontFamily: fonts.medium, fontSize: 14 },
  bio: { color: colors.onSurfaceSecondary, fontSize: 14, lineHeight: 20, marginTop: 4 },
  statsRow: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: 16, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: 2 },
  statValue: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 26, letterSpacing: -0.8 },
  statLabel: { color: colors.muted, fontFamily: fonts.medium, fontSize: 13 },
  kicker: { color: colors.brandPrimary, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 2 },
  levelCard: { borderRadius: 22, padding: spacing.xl, borderWidth: 1, gap: spacing.xs },
  levelName: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 48, letterSpacing: -1.2, lineHeight: 52 },
  giftLine: { color: colors.onSurfaceSecondary, fontSize: 13 },
  whitePill: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.onSurface, height: 42, paddingHorizontal: spacing.lg, borderRadius: 999, marginTop: spacing.md },
  whiteText: { color: "#0B0B0D", fontFamily: fonts.bold, fontSize: 14 },
  wallet: { backgroundColor: colors.surfaceSecondary, borderRadius: 22, padding: spacing.xl, borderWidth: 1, borderColor: colors.brandPrimary },
  walletValue: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 48, letterSpacing: -1.2, lineHeight: 54, marginTop: 4 },
  h2: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 28, letterSpacing: -0.8, lineHeight: 32 },
  sub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15 },
  ticket: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: 18, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  dateBox: { width: 56, height: 60, borderRadius: 14, backgroundColor: colors.onSurface, alignItems: "center", justifyContent: "center" },
  dateMon: { color: colors.brandSecondary, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1 },
  dateDay: { color: "#0B0B0D", fontFamily: fonts.bold, fontSize: 24, lineHeight: 26 },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: 18, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  rowTitle: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 16 },
  rowSub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  rowPrice: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 16 },
  pill: { fontSize: 10, fontWeight: "800", letterSpacing: 1, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, overflow: "hidden" },
  pillLive: { backgroundColor: colors.success, color: colors.onSuccess },
  pillMuted: { backgroundColor: colors.surfaceTertiary, color: colors.onSurfaceTertiary },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tile: { width: "48.8%", flexGrow: 1, minHeight: 112, justifyContent: "space-between", padding: spacing.md, borderRadius: 18, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  tileTitle: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 16, letterSpacing: -0.3 },
  tileSub: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  settings: { borderRadius: 18, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  setRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, minHeight: 64 },
  setBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  empty: { color: colors.muted, fontSize: 14, paddingVertical: spacing.sm },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, height: 52, borderRadius: 999, borderWidth: 1, borderColor: colors.border },
  logoutText: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 15 },
  boxBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.xs },
  boxText: { color: colors.brandPrimary, fontWeight: "800", fontSize: 12 },
  cancelText: { color: colors.muted, fontWeight: "700", fontSize: 12, textDecorationLine: "underline" },
});
