import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, EmailPrefs, PushPrefs } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { FadeIn, IconBadge, PressScale, SectionHead, type Tint } from "@/src/motion";
import { Text } from "@/src/text";
import { colors, fonts, spacing } from "@/src/theme";

type Icon = ComponentProps<typeof IconBadge>["icon"];
type Row<K> = { key: K; title: string; sub: string; icon: Icon; tint: Tint };

/** The alert categories. Each can go to the phone, to email, or both. */
const ALERT_ROWS: (Row<keyof PushPrefs> & { hosts?: boolean; sellers?: boolean })[] = [
  { key: "updates", title: "Guest list & bookings", sub: "Approvals, waitlist spots, tables, dinners and pickups", icon: "check-circle", tint: "mint" },
  { key: "concierge", title: "Concierge replies", sub: "When your lifestyle manager answers", icon: "message-circle", tint: "violet" },
  { key: "event_night", title: "Event night", sub: "2 hours before doors, ticket ready to scan", icon: "moon", tint: "gold" },
  { key: "table_offers", title: "VIP table offers", sub: "On event day, when tables are still open", icon: "star", tint: "rose" },
  { key: "sales", title: "Sales & weekly recap", sub: "Each sale through your code, plus a Monday summary", icon: "trending-up", tint: "sky", sellers: true },
  { key: "door_rush", title: "Door rush", sub: "Live check-in counts on event night", icon: "users", tint: "coral", hosts: true },
];

const EMAIL_ROWS: (Row<keyof EmailPrefs> & { promoters?: boolean; hosts?: boolean })[] = [
  { key: "reminders", title: "Event reminders", sub: "Your QR ticket the day before", icon: "calendar", tint: "gold" },
  { key: "receipts", title: "Renewal receipts", sub: "Each time Silver or Gold renews", icon: "file-text", tint: "slate" },
  { key: "feedback", title: "Rate your night", sub: "The morning after, earn bonus points", icon: "thumbs-up", tint: "mint" },
  { key: "offers", title: "Member offers", sub: "Exclusive discounts and perks", icon: "gift", tint: "rose" },
  { key: "recap", title: "Weekly recap", sub: "Monday summary with your earnings chart", icon: "bar-chart-2", tint: "sky", promoters: true },
  { key: "payouts", title: "Payout statements", sub: "What you earned and what we sent", icon: "credit-card", tint: "mint", promoters: true },
  { key: "summary", title: "Night summary", sub: "Morning-after report: arrivals, peak hour, revenue", icon: "sunrise", tint: "gold", hosts: true },
  { key: "monthly", title: "Monthly venue report", sub: "Attendance, revenue and rating trends", icon: "pie-chart", tint: "violet", hosts: true },
  { key: "newsletter", title: "Newsletter", sub: "Lifestyle stories and new venues", icon: "book-open", tint: "coral" },
];

function Toggle({ id, value, onChange, label }: { id: string; value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Switch testID={id} value={value} onValueChange={onChange} accessibilityLabel={label}
      trackColor={{ true: colors.brandPrimary, false: colors.borderStrong }} thumbColor={colors.onSurface}
      {...({ activeThumbColor: colors.onSurface } as object)} />
  );
}

/** Members choose which alerts reach their phone and their inbox. Booking confirmations are always emailed. */
export default function EmailSettings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["email-prefs"], queryFn: api.emailPrefs });
  const { data: push, isLoading: pushLoading } = useQuery({ queryKey: ["push-prefs"], queryFn: api.pushPrefs });
  const { data: mail, isLoading: mailLoading } = useQuery({ queryKey: ["alert-emails"], queryFn: api.alertEmails });
  const optimistic = <T,>(key: string, fn: (p: T) => Promise<T>) => ({
    mutationFn: fn,
    onMutate: (p: T) => qc.setQueryData([key], p),
    onError: () => qc.invalidateQueries({ queryKey: [key] }),
  });
  const save = useMutation(optimistic<EmailPrefs>("email-prefs", api.saveEmailPrefs));
  const savePush = useMutation(optimistic<PushPrefs>("push-prefs", api.savePushPrefs));
  const saveMail = useMutation(optimistic<PushPrefs>("alert-emails", api.saveAlertEmails));
  const test = useMutation({ mutationFn: api.testAlertEmail });
  const testPush = useMutation({ mutationFn: api.testPush });
  const sells = user?.role === "promoter" || user?.role === "venue_owner" || user?.role === "admin";
  const hosts = user?.role === "venue_owner" || user?.role === "admin";
  const alertRows = ALERT_ROWS.filter((r) => (!r.sellers || sells) && (!r.hosts || hosts));
  const err = save.error ?? savePush.error ?? saveMail.error;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing["3xl"], gap: spacing["2xl"] }}>
        <View>
          <Pressable testID="email-settings-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))} style={styles.iconBtn} accessibilityLabel="Back">
            <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={styles.display}>notifications</Text>
          <Text style={styles.lede}>Choose what reaches your phone and your inbox{user?.email ? ` (${user.email})` : ""}.</Text>
        </View>

        {isLoading || pushLoading || mailLoading || !data || !push || !mail ? (
          <ActivityIndicator color={colors.brandPrimary} />
        ) : (
          <>
            <View style={{ gap: spacing.md }}>
              <SectionHead title="alerts" sub="each one can go to your phone, your email, or both" />
              <View style={styles.legend}>
                <View style={{ flex: 1 }} />
                <Text style={styles.legendText}>Phone</Text>
                <Text style={styles.legendText}>Email</Text>
              </View>
              {alertRows.map((r, i) => (
                <FadeIn key={r.key} index={i}>
                  <View style={styles.card} testID={`alert-row-${r.key}`}>
                    <IconBadge icon={r.icon} tint={r.tint} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title}>{r.title}</Text>
                      <Text style={styles.sub}>{r.sub}</Text>
                    </View>
                    <View style={styles.col}>
                      <Toggle id={`pref-push-${r.key}`} label={`${r.title} on phone`} value={push[r.key]} onChange={(v) => savePush.mutate({ ...push, [r.key]: v })} />
                    </View>
                    <View style={styles.col}>
                      <Toggle id={`pref-mail-${r.key}`} label={`${r.title} by email`} value={mail[r.key]} onChange={(v) => saveMail.mutate({ ...mail, [r.key]: v })} />
                    </View>
                  </View>
                </FadeIn>
              ))}
              <PressScale testID="test-alert-email" onPress={() => test.mutate()} disabled={test.isPending} style={styles.testBtn}>
                <FeatherIcon name="send" size={16} color="#0B0B0D" />
                <Text style={styles.testText}>{test.isPending ? "Sending…" : "Send me a test email"}</Text>
              </PressScale>
              {test.data ? (
                <Text testID="test-alert-result" style={[styles.note, { color: test.data.ok ? colors.success : colors.error }]}>
                  {test.data.ok ? `Sent to ${test.data.to} ✓ Check your inbox, and your spam folder the first time.` : `Couldn't send: ${test.data.reason}`}
                </Text>
              ) : null}
              {test.error ? <Text style={[styles.note, { color: colors.error }]}>{test.error.message}</Text> : null}
              <PressScale testID="test-push" onPress={() => testPush.mutate()} disabled={testPush.isPending} style={styles.ghostBtn}>
                <FeatherIcon name="smartphone" size={16} color={colors.onSurface} />
                <Text style={styles.ghostText}>{testPush.isPending ? "Sending…" : "Send me a test phone alert"}</Text>
              </PressScale>
              {testPush.data ? (
                <Text testID="test-push-result" style={[styles.note, { color: testPush.data.ok ? colors.success : colors.error }]}>
                  {testPush.data.ok
                    ? `Sent to ${testPush.data.devices} phone${testPush.data.devices === 1 ? "" : "s"} ✓ It should pop up in a few seconds.`
                    : testPush.data.reason}
                </Text>
              ) : null}
              {testPush.error ? <Text style={[styles.note, { color: colors.error }]}>{testPush.error.message}</Text> : null}
              <Text style={styles.note}>Phone alerts need notifications allowed for Nocturne in your phone settings. Every email has a link to turn that kind off, and you&apos;ll never get more than 10 alert emails a day.</Text>
            </View>

            <View style={{ gap: spacing.md }}>
              <SectionHead title="emails" sub="reminders, receipts, reports and news" />
              {EMAIL_ROWS.filter((r) => (!r.promoters || user?.role === "promoter") && (!r.hosts || hosts)).map((r, i) => (
                <FadeIn key={r.key} index={i}>
                  <Pressable testID={`pref-row-${r.key}`} onPress={() => save.mutate({ ...data, [r.key]: !data[r.key] })} style={styles.card}
                    accessibilityRole="switch" accessibilityState={{ checked: data[r.key] }}>
                    <IconBadge icon={r.icon} tint={r.tint} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title}>{r.title}</Text>
                      <Text style={styles.sub}>{r.sub}</Text>
                    </View>
                    <Toggle id={`pref-${r.key}`} label={r.title} value={data[r.key]} onChange={(v) => save.mutate({ ...data, [r.key]: v })} />
                  </Pressable>
                </FadeIn>
              ))}
              <Text style={styles.note}>Ticket and booking confirmations are always emailed so you can get in.</Text>
            </View>
            {err ? <Text style={[styles.note, { color: colors.error }]}>{err.message}</Text> : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center", marginBottom: spacing.lg },
  display: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 40, letterSpacing: -1.2, lineHeight: 46 },
  lede: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15, marginTop: 4, lineHeight: 21 },
  legend: { flexDirection: "row", paddingHorizontal: spacing.md, marginBottom: -spacing.sm },
  legendText: { width: 58, textAlign: "center", color: colors.muted, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  card: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 72, padding: spacing.md, borderRadius: 20,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  col: { width: 58, alignItems: "center" },
  title: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 15 },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
  testBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 999, backgroundColor: colors.onSurface, marginTop: spacing.sm },
  testText: { color: "#0B0B0D", fontFamily: fonts.bold, fontSize: 15 },
  ghostBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 999, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surfaceSecondary },
  ghostText: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 15 },
  note: { color: colors.muted, fontSize: 12, lineHeight: 18 },
});
