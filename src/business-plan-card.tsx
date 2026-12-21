import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { api } from "./api";
import { colors, radius, spacing } from "./theme";
import { DIGITAL_SALES_ALLOWED } from "./store-rules";

/** Host Studio header: current business plan, or a clear prompt to pick one (hosting is paused without a plan). */
export function BusinessPlanCard() {
  const router = useRouter();
  const { data } = useQuery({ queryKey: ["business-plans"], queryFn: api.businessPlans });
  if (!data) return null;
  const me = data.me;
  const plan = data.plans.find((p) => p.key === me.plan);
  if (!me.active) {
    return (
      <Pressable testID="biz-plan-paywall" onPress={() => router.push("/business-plans")} style={[s.card, s.alert]}>
        <Text style={s.title}>Pick a business plan to keep hosting</Text>
        <Text style={s.text}>Your venues and events are hidden from guests until you choose Standard, Premium, VIP/Supreme or Chains & Luxury.</Text>
        {DIGITAL_SALES_ALLOWED ? <Text style={s.cta}>Start {data.trial_days} days free →</Text> : null}
      </Pressable>
    );
  }
  return (
    <Pressable testID="biz-plan-current" onPress={() => router.push("/business-plans")} style={s.card}>
      <Text style={s.title}>{me.comp ? "Complimentary VIP plan" : `${plan?.name ?? "Business"} plan`}{me.status === "trialing" ? " · free trial" : ""}</Text>
      <Text style={s.text}>
        {me.comp ? "Hosting is on us — thanks for being a launch partner." : me.early ? "Early-bird pricing locked in ✦" : "Manage or upgrade your plan"}
        {me.status === "past_due" ? " · payment failed — update your card" : ""}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: 4, borderWidth: 1, borderColor: colors.border },
  alert: { borderColor: colors.brandPrimary, borderWidth: 2 },
  title: { color: colors.onSurface, fontWeight: "800", fontSize: 16 },
  text: { color: colors.muted, fontSize: 13 },
  cta: { color: colors.brandPrimary, fontWeight: "800", marginTop: 4 },
});
