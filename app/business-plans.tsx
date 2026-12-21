import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { startCheckout } from "@/src/payments";
import { DIGITAL_SALES_ALLOWED, IOS_PLAN_NOTE } from "@/src/store-rules";
import { colors, radius, spacing } from "@/src/theme";

/** Business plans for venues, restaurants, shops and hosts — 7 days free, early-bird pricing for the first 100. */
export default function BusinessPlans() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, error, refetch } = useQuery({ queryKey: ["business-plans"], queryFn: api.businessPlans });
  const buy = useMutation({ mutationFn: (plan: string) => startCheckout({ kind: "business", plan }, router) });
  const early = !!data && (data.me.early || data.early_spots_left > 0);
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="biz-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Business plans</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: insets.bottom + spacing.xl }}>
        <Text style={styles.lead}>List your club, bar, restaurant, shop or events and reach Nocturne members. Every plan starts with
          {" "}{data?.trial_days ?? 7} days free — cancel anytime before it ends and you won&apos;t be charged.</Text>
        {!data && !error ? <ActivityIndicator color={colors.brandPrimary} /> : null}
        {error ? (
          <Pressable testID="biz-retry" onPress={() => refetch()}><Text style={styles.err}>Couldn&apos;t load plans — tap to retry</Text></Pressable>
        ) : null}
        {early ? (
          <View style={styles.early} testID="biz-early-banner">
            <Text style={styles.earlyTitle}>✦ Early-bird: {data!.me.early ? "locked in for you" : `${data!.early_spots_left} of 100 spots left`}</Text>
            <Text style={styles.earlyText}>30% off your first {data!.early_first_months} months, then 20% off for life.</Text>
          </View>
        ) : null}
        {data?.plans.map((p) => {
          const current = data.me.plan === p.key && data.me.active && !data.me.comp;
          return (
            <View key={p.key} style={[styles.card, p.key === "vip" && styles.popular]} testID={`biz-plan-${p.key}`}>
              {p.key === "vip" ? <Text style={styles.tag}>MOST POPULAR</Text> : null}
              <Text style={styles.name}>{p.name}</Text>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing.sm }}>
                <Text style={styles.price}>${early ? p.early_price.toFixed(0) : p.price.toFixed(0)}</Text>
                <Text style={styles.per}>/month</Text>
                {early ? <Text style={styles.strike}>${p.price.toFixed(0)}</Text> : null}
              </View>
              {early ? <Text style={styles.per}>then ${p.early_life_price.toFixed(0)}/month for life</Text> : null}
              {p.perks.map((k) => (
                <View key={k} style={styles.perk}>
                  <FeatherIcon name="check" size={14} color={colors.brandPrimary} />
                  <Text style={styles.perkText}>{k}</Text>
                </View>
              ))}
              {DIGITAL_SALES_ALLOWED ? <Pressable testID={`biz-choose-${p.key}`} disabled={current || buy.isPending} onPress={() => buy.mutate(p.key)}
                style={[styles.btn, current && { opacity: 0.5 }]}>
                <Text style={styles.btnText}>{current ? "Your plan" : data.me.trial_available ? `Start ${data.trial_days} days free` : `Choose ${p.name}`}</Text>
              </Pressable> : null}
            </View>
          );
        })}
        {!DIGITAL_SALES_ALLOWED ? <Text style={styles.fine} testID="biz-ios-note">{IOS_PLAN_NOTE}</Text> : null}
        {buy.error ? <Text style={styles.err} testID="biz-error">{buy.error.message}</Text> : null}
        <Text style={styles.fine}>Billed monthly by card through Stripe after the free week. Higher plans list more venues, show higher in
          search and discovery, and lower the booking fee your guests pay.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: colors.onSurface, fontSize: 18, fontWeight: "800" },
  lead: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  early: { backgroundColor: colors.brandPrimary, borderRadius: radius.lg, padding: spacing.lg, gap: 4 },
  earlyTitle: { color: colors.onBrandPrimary, fontWeight: "900", fontSize: 15 },
  earlyText: { color: colors.onBrandPrimary, fontSize: 13 },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  popular: { borderColor: colors.brandPrimary, borderWidth: 2 },
  tag: { color: colors.brandPrimary, fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  name: { color: colors.onSurface, fontSize: 20, fontWeight: "900" },
  price: { color: colors.onSurface, fontSize: 32, fontWeight: "900" },
  per: { color: colors.muted, fontSize: 13, marginBottom: 4 },
  strike: { color: colors.muted, fontSize: 14, textDecorationLine: "line-through", marginBottom: 6 },
  perk: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  perkText: { color: colors.onSurface, fontSize: 14, flex: 1 },
  btn: { minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center", marginTop: spacing.sm },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800" },
  err: { color: colors.error, fontSize: 13 },
  fine: { color: colors.muted, fontSize: 12, lineHeight: 18 },
});
