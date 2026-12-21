import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { Level, LEVEL_INFO } from "@/src/levels";
import { colors, fonts, radius, spacing } from "@/src/theme";
import { DIGITAL_SALES_ALLOWED, IOS_PLAN_NOTE } from "@/src/store-rules";
import { startCheckout } from "@/src/payments";

const ORDER: Level[] = ["bronze", "silver", "gold"];
const TAGLINE: Record<Level, string> = {
  bronze: "Everything you need for a great night out",
  silver: "Better tables, ticket discounts and Luxe access",
  gold: "The most exclusive clubs, jets, yachts and mansions",
};

export default function Membership() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, refresh } = useAuth();
  const current = (user?.level ?? "bronze") as Level;
  const [selected, setSelected] = useState<Level>(current === "gold" ? "gold" : current === "silver" ? "gold" : "silver");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const business = user?.role === "admin" || user?.role === "venue_owner";
  const bronzeFree = user?.membership_tier === "free_girl";
  const [renewBusy, setRenewBusy] = useState(false);
  const [yearlyPick, setYearly] = useState<boolean | null>(null);
  const { data: sub, refetch: refetchSub } = useQuery({
    queryKey: ["subscription"], queryFn: api.subscription, enabled: !!user && user.role !== "admin" && user.role !== "venue_owner",
  });
  // the toggle starts on the member's current billing (yearly Gold) so nobody switches by accident
  const yearly = yearlyPick ?? (!!sub?.active && sub.level === "gold" && sub.interval === "year");

  async function onChange(level: Level = selected) {
    setSelected(level);
    setBusy(true);
    setMsg(null);
    try {
      if (level === "bronze" && bronzeFree) {
        await api.upgrade(level);
        await refresh();
        await refetchSub();
        setMsg({ ok: true, text: "You're on free Bronze. Your monthly plan has been cancelled." });
        return;
      }
      await startCheckout({ kind: "membership", level, interval: level === "gold" && yearly ? "year" : "month" }, router);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Try again" });
    } finally {
      setBusy(false);
    }
  }

  async function toggleRenewal() {
    if (!sub) return;
    setRenewBusy(true);
    setMsg(null);
    try {
      await api.setRenewal(sub.cancel_at_period_end ? "resume" : "cancel");
      await refetchSub();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Try again" });
    } finally {
      setRenewBusy(false);
    }
  }

  const renewDate = sub?.renews_at ? new Date(sub.renews_at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" }) : "";

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>Choose your plan</Text>
        <Pressable testID="membership-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="x" size={22} color={colors.onSurface} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: insets.bottom + spacing["2xl"], gap: spacing.lg }}>
        {DIGITAL_SALES_ALLOWED && !business ? (
          <View style={styles.seg} testID="billing-toggle">
            {([false, true] as const).map((y) => (
              <Pressable key={String(y)} testID={y ? "billing-yearly" : "billing-monthly"} onPress={() => setYearly(y)} style={[styles.segBtn, yearly === y && styles.segOn]}>
                <Text style={[styles.segText, yearly === y && styles.segTextOn]}>
                  {y ? "Annually" : "Monthly"}{y ? <Text style={styles.save}> · 17% off</Text> : null}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {business ? (
          <Text style={styles.note} testID="membership-business-note">Business accounts already have full Gold access.</Text>
        ) : null}
        {sub?.active && sub.level ? (
          <View style={styles.subCard} testID="subscription-card">
            <Text style={styles.subTitle}>
              Your plan: {LEVEL_INFO[sub.level as Level].label} · {sub.status === "trialing" ? "7-day trial" : sub.status === "past_due" ? "payment due" : sub.interval === "year" ? "yearly" : "monthly"}
            </Text>
            <Text style={styles.subText} testID="subscription-renewal">
              {sub.cancel_at_period_end
                ? `Ends on ${renewDate}. You won't be charged again.`
                : sub.status === "trialing"
                  ? `Trial until ${renewDate}, then $${LEVEL_INFO[sub.level as Level].price}/month. Cancel before then and you won't be charged again.`
                  : `Renews automatically on ${renewDate}${sub.interval === "year" ? " (yearly)" : ""}.`}
            </Text>
            {sub.manageable ? (
              <Pressable testID="subscription-toggle-btn" onPress={toggleRenewal} disabled={renewBusy} style={styles.subBtn}>
                <Text style={styles.subBtnText}>{renewBusy ? "Updating…" : sub.cancel_at_period_end ? "Keep my plan" : "Cancel subscription"}</Text>
              </Pressable>
            ) : (
              <Text style={styles.subText} testID="subscription-manage-note">To change auto-renew, message your concierge.</Text>
            )}
          </View>
        ) : null}
        {(yearly ? (["gold"] as Level[]) : ORDER).map((lvl) => {
          const info = LEVEL_INFO[lvl];
          const isCurrent = lvl === current && (!sub?.active || sub.level === lvl);
          const free = lvl === "bronze" && bronzeFree;
          const year = yearly && lvl === "gold";
          const trialHere = !year && !!sub?.trial_available && !free;
          const big = free ? "$0" : year ? "$1,490" : trialHere ? "$1" : `$${info.price}`;
          const per = free ? "free for women" : year ? "/ year" : trialHere ? "/ 7 days" : "/ month";
          const line = free ? "No card needed. Upgrade anytime."
            : year ? "Billed yearly. That's 2 months free vs monthly."
              : trialHere ? `Renews after 7 days at $${info.price}/month` : "Billed monthly. Cancel anytime.";
          const onThis = !!sub?.active && sub.level === lvl && sub.interval === (year ? "year" : "month");
          const cta = onThis || (free && current === "bronze") ? "Your current plan"
            : free ? "Switch to free Bronze" : trialHere ? `Get ${info.label} · 7 days for $1` : `Get ${info.label}`;
          return (
            <View key={lvl} testID={`level-card-${lvl}`} style={[styles.card, lvl === "gold" && styles.cardGold]}>
              <View style={styles.cardHead}>
                <Text style={[styles.cardTitle, { color: info.color }]}>{info.label}</Text>
                {isCurrent ? <Text style={styles.current} testID={`level-current-${lvl}`}>CURRENT</Text>
                  : lvl === "silver" ? <Text style={styles.popular}>MOST POPULAR</Text> : null}
              </View>
              <Text style={styles.tagline}>{TAGLINE[lvl]}</Text>
              {DIGITAL_SALES_ALLOWED || free ? (
                <>
                  <Text style={styles.price}>{big}<Text style={styles.per}> {per}</Text></Text>
                  <Text style={styles.line}>{line}</Text>
                </>
              ) : null}
              <View style={styles.perks}>
                {info.perks.map((p) => (
                  <View key={p} style={styles.perk}>
                    <FeatherIcon name="check" size={15} color={info.color} />
                    <Text style={styles.perkText}>{p}</Text>
                  </View>
                ))}
              </View>
              {!business && DIGITAL_SALES_ALLOWED ? (
                <Pressable
                  testID={`level-get-${lvl}`}
                  disabled={busy || onThis || (free && current === "bronze")}
                  onPress={() => onChange(lvl)}
                  style={[styles.cta, (onThis || (free && current === "bronze")) && styles.ctaOff]}
                >
                  <Text style={styles.ctaText}>{busy && selected === lvl ? "Opening checkout…" : cta}</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {yearly ? <Text style={styles.hint}>Bronze and Silver are billed monthly.</Text> : null}
        {msg ? <Text testID="membership-msg" style={{ color: msg.ok ? colors.success : colors.error }}>{msg.text}</Text> : null}
        {!DIGITAL_SALES_ALLOWED ? <Text style={styles.hint} testID="membership-ios-note">{IOS_PLAN_NOTE}</Text> : null}
        {DIGITAL_SALES_ALLOWED ? (
          <Text style={styles.hint}>
            Secure card billing by Stripe. Plans renew automatically until you cancel in Profile → Membership. Cancel during the 7 days and
            you won&apos;t pay the monthly price; the $1 isn&apos;t refunded. No refunds for part months.
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  title: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 30, letterSpacing: -1 },
  iconBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  seg: { flexDirection: "row", padding: 5, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  segBtn: { flex: 1, height: 50, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.surfaceTertiary },
  segText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 16 },
  segTextOn: { color: colors.onSurface },
  save: { color: colors.success, fontFamily: fonts.semi },
  note: { color: colors.brandPrimary, fontSize: 13 },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: 22, padding: spacing.xl, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  cardGold: { borderColor: colors.brandPrimary },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  cardTitle: { fontFamily: fonts.bold, fontSize: 26, letterSpacing: -0.6 },
  tagline: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15, marginBottom: spacing.md },
  price: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 52, letterSpacing: -1.2, lineHeight: 58 },
  per: { color: colors.muted, fontFamily: fonts.medium, fontSize: 18, letterSpacing: 0 },
  line: { color: colors.onSurfaceSecondary, fontFamily: fonts.medium, fontSize: 15 },
  current: { color: colors.onSurface, fontSize: 10, fontWeight: "800", letterSpacing: 1, backgroundColor: colors.surfaceTertiary, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, overflow: "hidden" },
  popular: { color: colors.onBrandPrimary, fontSize: 10, fontWeight: "800", letterSpacing: 1, backgroundColor: colors.brandPrimary, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, overflow: "hidden" },
  perks: { gap: spacing.sm, marginVertical: spacing.md, padding: spacing.md, borderRadius: 14, backgroundColor: colors.surface },
  perk: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  perkText: { color: colors.onSurfaceSecondary, fontSize: 14, flex: 1, lineHeight: 19 },
  cta: { height: 56, borderRadius: 999, backgroundColor: colors.onSurface, alignItems: "center", justifyContent: "center" },
  ctaOff: { backgroundColor: colors.surfaceTertiary },
  ctaText: { color: "#0B0B0D", fontFamily: fonts.bold, fontSize: 17 },
  hint: { color: colors.muted, fontSize: 12, textAlign: "center", lineHeight: 17 },
  subCard: { backgroundColor: colors.surfaceSecondary, borderRadius: 18, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.brandPrimary },
  subTitle: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  subText: { color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 19 },
  subBtn: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  subBtnText: { color: colors.onSurface, fontSize: 13, fontWeight: "700" },
});
