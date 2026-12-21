import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { buildTimes, DOORS, ENDS, hourLabel, readTimes, START_HOURS, timeOf } from "@/src/event-times";
import { PhotoButton } from "@/src/photo-button";
import { colors, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

/** Edit a published event: details, price, cover, capacity and times. Ticket holders are told if the time moves. */
export default function EditEvent() {
  const { id, copied } = useLocalSearchParams<{ id: string; copied?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { data: ev } = useQuery({ queryKey: ["event", id], queryFn: () => api.getEvent(id!) });
  const [f, setF] = useState<{ title: string; description: string; price: string; capacity: string; image_url: string } | null>(null);
  const [night, setNight] = useState<Date | null>(null);
  const [hour, setHour] = useState(22);
  const [doorsMin, setDoorsMin] = useState("0");
  const [endHrs, setEndHrs] = useState("0");
  const [minute, setMinute] = useState(0);
  const [touched, setTouched] = useState(false); // only send times when a time control changed
  const [allWeeks, setAllWeeks] = useState(false);
  const dayScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!ev || f) return;
    setF({ title: ev.title, description: ev.description, price: String(ev.price), capacity: String(ev.capacity), image_url: ev.image_url });
    const t = readTimes(ev.date, ev.doors_at, ev.ends_at);
    setNight(t.night);
    setHour(t.hour);
    setMinute(t.minute);
    setDoorsMin(t.doorsMin);
    setEndHrs(t.endHrs);
  }, [ev, f]);

  if (!ev || !f || !night) {
    return <View style={[styles.root, { justifyContent: "center" }]}><ActivityIndicator color={colors.brandPrimary} /></View>;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nights = Array.from({ length: 45 }, (_, i) => new Date(today.getTime() + i * 86400000));
  if (!nights.some((d) => d.toDateString() === night.toDateString())) nights.unshift(night);
  const { start, doors, ends } = buildTimes(night, hour, doorsMin, endHrs, minute);
  const nightIdx = nights.findIndex((d) => d.toDateString() === night.toDateString());
  const hours = START_HOURS.includes(hour) ? START_HOURS : [hour, ...START_HOURS];
  const touch = <T,>(fn: (v: T) => void) => (v: T) => { setMsg(null); setTouched(true); fn(v); };
  const set = (k: keyof typeof f) => (v: string) => { setMsg(null); setF({ ...f, [k]: v }); };

  async function save() {
    const price = parseFloat(f!.price);
    if (!f!.title.trim()) return setMsg({ ok: false, text: "Give your event a title" });
    if (isNaN(price) || price < 0) return setMsg({ ok: false, text: "Enter a valid ticket price" });
    setBusy(true);
    try {
      const timeChanged = touched && start.getTime() !== new Date(ev!.date).getTime();
      await api.editEvent(id!, {
        title: f!.title.trim(), description: f!.description.trim(), price, image_url: f!.image_url.trim(),
        capacity: Math.max(1, parseInt(f!.capacity, 10) || ev!.capacity),
        ...(touched ? {
          ...(timeChanged ? { date: start.toISOString() } : {}),
          doors_at: doors.toISOString(), ...(ends ? { ends_at: ends.toISOString() } : { clear_ends: true }),
        } : {}),
      });
      let others = 0;
      if (allWeeks && ev!.series_id) {
        others = (await api.editSeries(id!, {
          title: f!.title.trim(), description: f!.description.trim(), price, image_url: f!.image_url.trim(),
          shift_minutes: timeChanged ? Math.round((start.getTime() - new Date(ev!.date).getTime()) / 60000) : 0,
        })).updated;
      }
      qc.invalidateQueries({ queryKey: ["event", id] });
      qc.invalidateQueries({ queryKey: ["events"] });
      qc.invalidateQueries({ queryKey: ["host-events"] });
      setTouched(false);
      setMsg({ ok: true, text: `${timeChanged && ev!.tickets_sold ? "Saved ✓ Ticket holders were told about the new time." : "Saved ✓"}${others ? ` Also updated ${others} upcoming week${others === 1 ? "" : "s"}.` : ""}` });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Could not save" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="edit-event-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/host"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Edit event</Text>
        <View style={{ width: 44 }} />
      </View>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing["2xl"], gap: spacing.md }}>
        {copied ? (
          <View style={styles.when} testID="edit-copied">
            <FeatherIcon name="copy" size={16} color={colors.brandPrimary} />
            <Text style={styles.whenText}>{"Copied to the same night next week — it's live. Adjust anything below."}</Text>
          </View>
        ) : null}
        <Label t="Title" />
        <Input testID="edit-title" value={f.title} onChangeText={set("title")} />
        <Label t="Description" />
        <Input testID="edit-desc" value={f.description} onChangeText={set("description")} multiline />
        <Label t="Cover" />
        {f.image_url ? <Image source={f.image_url} style={styles.cover} contentFit="cover" testID="edit-cover-preview" /> : null}
        <Input testID="edit-cover" value={f.image_url} onChangeText={set("image_url")} autoCapitalize="none" placeholder="https://… image link" />
        <PhotoButton testID="edit-cover-upload" label="Upload a new cover" onUploaded={set("image_url")} />

        <Label t="Night" />
        <ScrollView ref={dayScroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}
          onLayout={() => dayScroll.current?.scrollTo({ x: Math.max(0, nightIdx - 1) * (56 + spacing.sm), animated: false })}>
          {nights.map((d, i) => {
            const on = d.toDateString() === night.toDateString();
            return (
              <Pressable key={d.toISOString()} testID={`edit-day-${i}`} onPress={() => touch(setNight)(d)} style={[styles.day, on && styles.on]}>
                <Text style={styles.dow}>{d.toLocaleDateString("en", { weekday: "short" }).toUpperCase()}</Text>
                <Text style={[styles.dnum, on && { color: colors.brandPrimary }]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Label t="Starts" />
        <Chips items={hours.map((h) => ({ key: String(h), label: hourLabel(h) }))} value={String(hour)} onChange={touch((v: string) => { setHour(Number(v)); setMinute(0); })} prefix="edit-time" />
        <Label t="Doors open" />
        <Chips items={DOORS} value={doorsMin} onChange={touch(setDoorsMin)} prefix="edit-doors" />
        <Label t="Ends" />
        <Chips items={ENDS} value={endHrs} onChange={touch(setEndHrs)} prefix="edit-ends" />
        <View style={styles.when} testID="edit-when">
          <FeatherIcon name="clock" size={16} color={colors.brandPrimary} />
          <Text style={styles.whenText}>
            {start.toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" })} · Doors {timeOf(doors)} · Starts {timeOf(start)}
            {ends ? ` · Ends ${timeOf(ends)}` : ""}
          </Text>
        </View>

        <Label t="Ticket price ($)" />
        <Input testID="edit-price" value={f.price} onChangeText={set("price")} keyboardType="decimal-pad" />
        <Label t={`Capacity (${ev.tickets_sold} sold)`} />
        <Input testID="edit-capacity" value={f.capacity} onChangeText={set("capacity")} keyboardType="number-pad" />
        <Text style={styles.hint}>Price changes apply to new tickets only; guests who already bought keep their price.</Text>

        {ev.series_id ? (
          <View style={styles.series}>
            <Text style={styles.seriesText}>Apply price, details and time shift to every upcoming week</Text>
            <Switch testID="edit-all-weeks" value={allWeeks} onValueChange={setAllWeeks} thumbColor={colors.onSurface}
              trackColor={{ true: colors.brandPrimary, false: colors.surfaceTertiary }} />
          </View>
        ) : null}
        {msg ? <Text style={[styles.msg, { color: msg.ok ? colors.success : colors.error }]} testID="edit-msg">{msg.text}</Text> : null}
        <LuxButton testID="edit-save" label={busy ? "Saving…" : "Save changes"} onPress={save} loading={busy} />
      </KeyboardAwareScrollView>
    </View>
  );
}

function Label({ t }: { t: string }) {
  return <Text style={styles.label}>{t}</Text>;
}
function Input(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, props.multiline && { minHeight: 88, textAlignVertical: "top" }]} />;
}
function Chips({ items, value, onChange, prefix }: { items: { key: string; label: string }[]; value: string; onChange: (k: string) => void; prefix: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
      {items.map((i) => (
        <Pressable key={i.key} testID={`${prefix}-${i.key}`} onPress={() => onChange(i.key)} style={[styles.chip, value === i.key && styles.chipOn]}>
          <Text style={[styles.chipText, value === i.key && styles.chipTextOn]}>{i.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "700" },
  label: { color: colors.muted, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", marginTop: spacing.xs },
  input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 14, color: colors.onSurface, fontSize: 15 },
  cover: { width: "100%", height: 160, borderRadius: radius.md },
  day: { flexShrink: 0, width: 56, height: 64, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  on: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  dow: { color: colors.muted, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  dnum: { color: colors.onSurface, fontSize: 20, fontWeight: "800" },
  chip: { flexShrink: 0, height: 40, paddingHorizontal: spacing.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontSize: 13, fontWeight: "600" },
  chipTextOn: { color: colors.onBrandPrimary },
  when: { flexDirection: "row", gap: spacing.sm, alignItems: "center", padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.brandTertiary },
  whenText: { color: colors.onSurface, fontSize: 14, fontWeight: "700", flex: 1 },
  hint: { color: colors.muted, fontSize: 12 },
  msg: { fontSize: 14, fontWeight: "700" },
  series: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 48 },
  seriesText: { color: colors.onSurface, fontSize: 14, flex: 1 },
});
