import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";

import { api, Dinner, MenuItem } from "./api";
import { startCheckout } from "./payments";
import { colors, radius, spacing } from "./theme";
import { GlowCard, IconBadge } from "./motion";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const nextDays = (n: number) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
const label12 = (t: string) => { const [h, m] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
/** "Today" and the current time at the venue (Pacific), so past slots grey out correctly from any phone time zone. */
const laNow = () => {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { today: `${p.year}-${p.month}-${p.day}`, nowHm: `${p.hour}:${p.minute}` };
};
const niceDay = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });

function Chip({ on, label, onPress, testID, sub, disabled }: { on: boolean; label: string; onPress: () => void; testID: string; sub?: string; disabled?: boolean }) {
  return (
    <Pressable testID={testID} onPress={onPress} disabled={disabled} style={[s.chip, on && s.chipOn, disabled && { opacity: 0.4 }]}>
      <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
      {sub ? <Text style={[s.chipSub, on && s.chipTextOn]}>{sub}</Text> : null}
    </Pressable>
  );
}

/** Restaurant page: table for 2–12, plus an optional club table after dinner the same night. */
export function DinnerReserve({ venueId, city, signedIn, initialDate, initialTime }:
  { venueId: string; city?: string; signedIn: boolean; initialDate?: string; initialTime?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const days = useMemo(() => nextDays(14), []);
  const [day, setDay] = useState(initialDate && days.some((d) => iso(d) === initialDate) ? initialDate : iso(days[0]));
  const [time, setTime] = useState(initialTime || "19:30");
  const [party, setParty] = useState(2);
  const [note, setNote] = useState("");
  const [club, setClub] = useState<string | null>(null);
  const { data: parties } = useQuery({ queryKey: ["dinner-parties", day, city], queryFn: () => api.dinnerParties(day, city) });
  const { data: slotData } = useQuery({ queryKey: ["dinner-slots", venueId, day], queryFn: () => api.dinnerSlots(venueId, day) });
  const slotLeft = slotData?.slots.find((x) => x.time === time)?.left ?? 0;
  const inSlots = !!slotData?.slots.some((x) => x.time === time);
  const st = slotData?.settings;
  const deposit = st?.deposit_party && party >= st.deposit_party ? st.deposit_amount ?? 0 : 0;
  const wait = useMutation({ mutationFn: () => api.joinWaitlist(venueId, { date: day, time, party }) });
  const { today, nowHm } = laNow();
  const reserve = useMutation({
    mutationFn: async () => {
      const r = await api.reserveDinner(venueId, { date: day, time, party, note: note.trim() || undefined, event_id: club || undefined });
      if (r.status === "pending_deposit") await startCheckout({ kind: "dinner", request_id: r.id }, router);
      return r;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["my-dinners"] }); qc.invalidateQueries({ queryKey: ["dinner-slots", venueId] }); },
  });
  const picked = parties?.find((p) => p.id === club);

  if (reserve.isSuccess) {
    return (
      <View style={s.card} testID="dinner-done">
        <Text style={s.title}>{reserve.data.status === "pending_deposit" ? "Table held — deposit pending" : reserve.data.status === "confirmed" ? "Table confirmed ✓" : "Request sent ✓"}</Text>
        <Text style={s.text}>{niceDay(day)} at {label12(time)} · {party} guests{reserve.data.status === "requested" ? " — the restaurant will confirm shortly." : ""}</Text>
        {picked ? (
          <Pressable testID="dinner-then-club-btn" onPress={() => router.push(`/event/${picked.id}`)} style={s.btn}>
            <Text style={s.btnText}>Next: book your table at {picked.title} →</Text>
          </Pressable>
        ) : null}
        <Pressable testID="dinner-view-mine" onPress={() => router.push("/my-dinners")} style={s.link}><Text style={s.linkText}>My reservations</Text></Pressable>
      </View>
    );
  }
  return (
    <View style={{ gap: spacing.sm }} testID="dinner-reserve">
      <Text style={s.section}>Reserve a table</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {days.map((d) => (
          <Chip key={iso(d)} testID={`dinner-day-${iso(d)}`} on={day === iso(d)} onPress={() => { setDay(iso(d)); setClub(null); wait.reset(); }}
            label={d.toLocaleDateString("en", { weekday: "short" })} sub={`${d.getDate()}`} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {(slotData?.slots ?? []).map((sl) => (
          <Chip key={sl.time} testID={`dinner-time-${sl.time}`} on={time === sl.time} onPress={() => { setTime(sl.time); wait.reset(); }} label={label12(sl.time)}
            sub={sl.left > 0 ? `${sl.left} left` : "Full · waitlist"} disabled={day === today && sl.time <= nowHm} />
        ))}
      </ScrollView>
      {slotData?.closed ? <Text style={s.err} testID="dinner-closed">Closed this day — pick another date.</Text> : null}
      <View style={s.partyRow}>
        <Text style={s.text}>Guests</Text>
        <Pressable testID="dinner-party-minus" onPress={() => setParty((p) => Math.max(2, p - 1))} style={s.step}><Text style={s.stepText}>−</Text></Pressable>
        <Text style={s.partyNum} testID="dinner-party">{party}</Text>
        <Pressable testID="dinner-party-plus" onPress={() => setParty((p) => Math.min(12, p + 1))} style={s.step}><Text style={s.stepText}>+</Text></Pressable>
      </View>
      <TextInput testID="dinner-note" value={note} onChangeText={setNote} maxLength={200} placeholder="Occasion or requests (optional)"
        placeholderTextColor={colors.muted} style={s.input} />
      {parties?.length ? (
        <>
          <Text style={s.section}>Then the club? 🍸</Text>
          <Text style={s.muted}>Pick a party that night — after dinner we take you straight to its table booking.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
            <Chip testID="dinner-club-none" on={!club} onPress={() => setClub(null)} label="Just dinner" />
            {parties.map((p) => (
              <Chip key={p.id} testID={`dinner-club-${p.id}`} on={club === p.id} onPress={() => setClub(p.id)} label={p.title}
                sub={`${p.venue_name} · ${new Date(p.date).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}`} />
            ))}
          </ScrollView>
        </>
      ) : null}
      {deposit ? <Text style={s.muted} testID="dinner-deposit-note">Parties of {st?.deposit_party}+ pay a ${deposit.toFixed(2)} deposit — refunded if you cancel 24+ hours ahead.</Text> : null}
      {inSlots && slotLeft <= 0 ? (
        wait.isSuccess ? <Text style={s.muted} testID="dinner-wait-ok">You&apos;re on the waitlist (#{wait.data.position}) — we&apos;ll alert you the moment a table frees up.</Text> : (
          <Pressable testID="dinner-wait-btn" disabled={wait.isPending} onPress={() => (signedIn ? wait.mutate() : router.push("/(auth)/welcome"))} style={s.ghost}>
            <Text style={s.linkText}>{wait.isPending ? "Joining…" : !signedIn ? "Sign in to join the waitlist" : `${label12(time)} is full · join the waitlist`}</Text>
          </Pressable>
        )
      ) : null}
      {wait.error ? <Text style={s.err}>{wait.error.message}</Text> : null}
      <Pressable testID="dinner-reserve-btn" disabled={reserve.isPending || (day === today && time <= nowHm) || slotLeft <= 0 || !!slotData?.closed}
        onPress={() => (signedIn ? reserve.mutate() : router.push("/(auth)/welcome"))}
        style={[s.btn, ((day === today && time <= nowHm) || slotLeft <= 0 || !!slotData?.closed) && { opacity: 0.45 }]}>
        <Text style={s.btnText}>{!signedIn ? "Sign in to reserve" : reserve.isPending ? "Reserving…" : deposit ? `Reserve · pay $${deposit.toFixed(2)} deposit` : club ? "Reserve dinner, then club table" : `Reserve for ${party}`}</Text>
      </Pressable>
      {reserve.error ? <Text style={s.err} testID="dinner-error">{reserve.error.message}</Text> : null}
    </View>
  );
}

/** Bakery / patisserie / dessert partner page: order ahead for a 30-minute pickup slot. */
export function PickupOrder({ partnerId, menu }: { partnerId: string; menu?: MenuItem[] }) {
  const router = useRouter();
  const qc = useQueryClient();
  const days = useMemo(() => nextDays(7), []);
  const [day, setDay] = useState(iso(days[0]));
  const [time, setTime] = useState("");
  const [items, setItems] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const hasMenu = !!menu?.length;
  const lines = Object.entries(qty).filter(([, n]) => n > 0).map(([item_id, n]) => ({ item_id, qty: n }));
  const total = (menu ?? []).reduce((t, m) => t + m.price * (qty[m.id] ?? 0), 0);
  const ready = !!time && (hasMenu ? lines.length > 0 : items.trim().length >= 2);
  const { data: slots } = useQuery({ queryKey: ["pickup-slots", partnerId, day], queryFn: () => api.pickupSlots(partnerId, day) });
  const { today, nowHm } = laNow();
  const order = useMutation({
    mutationFn: async () => {
      const o = await api.orderPickup(partnerId, hasMenu ? { date: day, time, lines } : { date: day, time, items: items.trim() });
      if (o.status === "pending_payment") await startCheckout({ kind: "pickup", request_id: o.id }, router);
      return o;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pickup-slots", partnerId, day] }); qc.invalidateQueries({ queryKey: ["my-pickups"] }); },
  });
  if (order.isSuccess) {
    return (
      <View style={s.card} testID="pickup-done">
        <Text style={s.title}>{order.data.status === "pending_payment" ? "Slot held — payment pending" : "Pickup booked 🥐"}</Text>
        <Text style={s.text}>{niceDay(day)} at {label12(time)} · code <Text style={{ fontWeight: "900" }} testID="pickup-code">{order.data.code}</Text></Text>
        <Text style={s.muted}>{order.data.status === "pending_payment" ? "Finish paying to lock in your slot (held 30 minutes)." : "Skip the line — show this code at the counter. We'll tell you when it's ready."}</Text>
        <Pressable testID="pickup-view-mine" onPress={() => router.push("/my-dinners")} style={s.link}>
          <Text style={s.linkText}>{order.data.status === "pending_payment" ? "Pay now in My orders" : "My orders"}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={[s.card, { gap: spacing.sm }]} testID="pickup-order">
      <Text style={s.title}>Order ahead · skip the line</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {days.map((d) => (
          <Chip key={iso(d)} testID={`pickup-day-${iso(d)}`} on={day === iso(d)} onPress={() => { setDay(iso(d)); setTime(""); }}
            label={d.toLocaleDateString("en", { weekday: "short" })} sub={`${d.getDate()}`} />
        ))}
      </ScrollView>
      <View style={s.slotWrap}>
        {(slots ?? []).map((sl) => (
          <Chip key={sl.time} testID={`pickup-slot-${sl.time}`} on={time === sl.time} onPress={() => setTime(sl.time)} label={label12(sl.time)}
            sub={sl.left > 0 ? `${sl.left} left` : "Full"} disabled={sl.left <= 0 || (day === today && sl.time <= nowHm)} />
        ))}
      </View>
      {hasMenu ? menu!.map((m) => (
        <View key={m.id} style={s.partyRow} testID={`menu-item-${m.id}`}>
          <Text style={[s.text, { flex: 1 }]}>{m.name} · ${m.price.toFixed(2)}</Text>
          <Pressable testID={`menu-minus-${m.id}`} onPress={() => setQty((q) => ({ ...q, [m.id]: Math.max(0, (q[m.id] ?? 0) - 1) }))} style={s.step}><Text style={s.stepText}>−</Text></Pressable>
          <Text style={s.partyNum} testID={`menu-qty-${m.id}`}>{qty[m.id] ?? 0}</Text>
          <Pressable testID={`menu-plus-${m.id}`} onPress={() => setQty((q) => ({ ...q, [m.id]: Math.min(24, (q[m.id] ?? 0) + 1) }))} style={s.step}><Text style={s.stepText}>+</Text></Pressable>
        </View>
      )) : (
        <TextInput testID="pickup-items" value={items} onChangeText={setItems} maxLength={200} multiline
          placeholder="What would you like? e.g. 6 macarons (pistachio, rose), 2 croissants" placeholderTextColor={colors.muted} style={[s.input, { minHeight: 64 }]} />
      )}
      <Pressable testID="pickup-order-btn" disabled={!ready || order.isPending} onPress={() => order.mutate()} style={[s.btn, !ready && { opacity: 0.5 }]}>
        <Text style={s.btnText}>{order.isPending ? "Booking…" : !time ? "Choose a pickup time" : hasMenu && !lines.length ? "Pick something from the menu" : hasMenu ? `Pay $${total.toFixed(2)} · pick up ${label12(time)}` : `Pick up at ${label12(time)}`}</Text>
      </Pressable>
      <Text style={s.muted}>{hasMenu ? "Paid in the app — just grab it and go." : "Pay at pickup."} Orders are held for 15 minutes past the slot.</Text>
      {order.error ? <Text style={s.err} testID="pickup-error">{order.error.message}</Text> : null}
    </View>
  );
}

/** Admin: confirm owner-posted restaurant grades before they reach the Restaurants board. */
export function GradeChecksCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["grade-checks"], queryFn: api.gradeChecks });
  const decide = useMutation({
    mutationFn: ({ id, ok }: { id: string; ok: boolean }) => api.decideGrade(id, ok),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["grade-checks"] }),
  });
  return (
    <GlowCard tint="mint" style={{ gap: spacing.sm }}><View testID="grade-checks" style={{ gap: spacing.sm }}>
      <View style={s.headRow}><IconBadge icon="award" tint="mint" /><Text style={[s.title, { flex: 1 }]}>Restaurant grade checks</Text></View>
      <Text style={s.muted}>Confirm each posted health grade against the city&apos;s inspection record before it shows on the Restaurants board.</Text>
      {data && !data.length ? <Text style={s.muted}>Nothing waiting ✓</Text> : null}
      {data?.map((v) => (
        <View key={v.id} style={s.row} testID={`grade-check-${v.id}`}>
          <Text style={s.text}>{v.name} · {v.city} · posted grade <Text style={{ fontWeight: "900" }}>{v.health_grade}</Text></Text>
          {v.phone || v.website ? <Text style={s.muted}>{[v.phone, v.website].filter(Boolean).join(" · ")}</Text> : null}
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Pressable testID={`grade-approve-${v.id}`} disabled={decide.isPending} onPress={() => decide.mutate({ id: v.id, ok: true })} style={[s.btn, { flex: 1 }]}>
              <Text style={s.btnText}>Confirm</Text>
            </Pressable>
            <Pressable testID={`grade-reject-${v.id}`} disabled={decide.isPending} onPress={() => decide.mutate({ id: v.id, ok: false })} style={[s.ghost, { flex: 1 }]}>
              <Text style={s.linkText}>Reject</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View></GlowCard>
  );
}

/** Admin: today's and upcoming bakery pickups — mark ready / picked up. */
export function AdminPickupsCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-pickups"], queryFn: api.adminPickups });
  const { data: shops } = useQuery({ queryKey: ["my-shops"], queryFn: api.myShops });
  const [shop, setShop] = useState("");
  const [email, setEmail] = useState("");
  const assign = useMutation({
    mutationFn: () => api.assignShopOwner(shop, email.trim()),
    onSuccess: () => { setEmail(""); qc.invalidateQueries({ queryKey: ["my-shops"] }); },
  });
  const set = useMutation({
    mutationFn: ({ id, st }: { id: string; st: "ready" | "picked_up" }) => api.setPickupStatus(id, st),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-pickups"] }),
  });
  return (
    <GlowCard tint="rose" index={1}><View testID="admin-pickups" style={{ gap: spacing.sm }}>
      <View style={s.headRow}><IconBadge icon="shopping-bag" tint="rose" /><Text style={[s.title, { flex: 1 }]}>Pastry pickups</Text></View>
      <Text style={s.muted}>Hand a bakery or patisserie to its owner&apos;s business account so they run their own pickups and menu.</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {shops?.map((p) => (
          <Chip key={p.id} testID={`assign-shop-${p.id}`} on={shop === p.id} onPress={() => setShop(p.id)} label={p.name} sub={p.owner_id ? "has owner" : "no owner"} />
        ))}
      </ScrollView>
      {shop ? (
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <TextInput testID="assign-owner-email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"
            placeholder="owner@business.com" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
          <Pressable testID="assign-owner-btn" disabled={!email.includes("@") || assign.isPending} onPress={() => assign.mutate()} style={s.btn}>
            <Text style={s.btnText}>Assign</Text>
          </Pressable>
        </View>
      ) : null}
      {assign.isSuccess ? <Text style={s.muted} testID="assign-owner-ok">Assigned to {assign.data.owner_name} ✓</Text> : null}
      {assign.error ? <Text style={s.err}>{assign.error.message}</Text> : null}
      {data?.map((o) => (
        <View key={o.id} style={s.row} testID={`admin-pickup-${o.id}`}>
          <Text style={s.text}>{o.partner_name} · {niceDay(o.date)} {label12(o.time)} · {o.code}</Text>
          <Text style={s.muted}>{o.guest_name} — {o.items} · {o.status.replace("_", " ")}</Text>
          {o.status === "requested" ? (
            <Pressable testID={`pickup-ready-${o.id}`} onPress={() => set.mutate({ id: o.id, st: "ready" })} style={s.ghost}><Text style={s.linkText}>Mark ready</Text></Pressable>
          ) : o.status === "ready" ? (
            <Pressable testID={`pickup-picked-${o.id}`} onPress={() => set.mutate({ id: o.id, st: "picked_up" })} style={s.ghost}><Text style={s.linkText}>Picked up</Text></Pressable>
          ) : null}
        </View>
      ))}
    </View></GlowCard>
  );
}

const HALF = Array.from({ length: 30 }, (_, i) => `${String(11 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`).filter((t) => t <= "23:30");

/** Restaurant owners: dinner hours and max tables per 30-minute slot. */
export function DinnerSettingsCard() {
  const { data: venues } = useQuery({ queryKey: ["host-venues"], queryFn: () => api.hostVenues() });
  const rest = (venues ?? []).filter((v) => /restaurant|eatery|bistro|grill|steakhouse|trattoria|brasserie|dining|sushi|kitchen/i.test(v.category));
  if (!rest.length) return null;
  return <>{rest.map((v) => <VenueDinnerSettings key={v.id} vid={v.id} name={v.name} initial={v.dinner_settings ?? undefined} />)}</>;
}

function VenueDinnerSettings({ vid, name, initial }: { vid: string; name: string; initial?: import("./api").DinnerSettings }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(initial?.open ?? "17:00");
  const [close, setClose] = useState(initial?.close ?? "22:00");
  const [max, setMax] = useState(initial?.max_tables ?? 6);
  const [depParty, setDepParty] = useState(initial?.deposit_party ?? 0);
  const [depAmt, setDepAmt] = useState(initial?.deposit_amount ?? 0);
  const [weekdays, setWeekdays] = useState<number[]>(initial?.closed_weekdays ?? []);
  const [dates, setDates] = useState<string[]>(initial?.closed_dates ?? []);
  const upcoming = useMemo(() => nextDays(60).map(iso), []);
  const save = useMutation({
    mutationFn: () => api.setDinnerSettings(vid, { open, close, max_tables: max, deposit_party: depParty, deposit_amount: depParty ? depAmt : 0,
      closed_weekdays: weekdays, closed_dates: dates }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["host-venues"] }),
  });
  return (
    <View style={[s.card, { marginTop: spacing.lg }]} testID={`dinner-settings-${vid}`}>
      <Text style={s.title}>{name} · dinner settings</Text>
      <Text style={s.muted}>First seating</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {HALF.map((t) => <Chip key={t} testID={`ds-open-${t}`} on={open === t} onPress={() => { save.reset(); setOpen(t); }} label={label12(t)} />)}
      </ScrollView>
      <Text style={s.muted}>Last seating</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {HALF.filter((t) => t >= open).map((t) => <Chip key={t} testID={`ds-close-${t}`} on={close === t} onPress={() => { save.reset(); setClose(t); }} label={label12(t)} />)}
      </ScrollView>
      <View style={s.partyRow}>
        <Text style={[s.text, { flex: 1 }]}>Max tables per half hour</Text>
        <Pressable testID="ds-max-minus" onPress={() => { save.reset(); setMax((m) => Math.max(1, m - 1)); }} style={s.step}><Text style={s.stepText}>−</Text></Pressable>
        <Text style={s.partyNum} testID="ds-max">{max}</Text>
        <Pressable testID="ds-max-plus" onPress={() => { save.reset(); setMax((m) => Math.min(100, m + 1)); }} style={s.step}><Text style={s.stepText}>+</Text></Pressable>
      </View>
      <View style={s.partyRow}>
        <Text style={[s.text, { flex: 1 }]}>Deposit for parties of {depParty ? `${depParty}+` : "— (off)"}</Text>
        <Pressable testID="ds-dep-minus" onPress={() => { save.reset(); setDepParty((m) => (m <= 2 ? 0 : m - 1)); }} style={s.step}><Text style={s.stepText}>−</Text></Pressable>
        <Pressable testID="ds-dep-plus" onPress={() => { save.reset(); setDepParty((m) => Math.min(12, m < 2 ? 6 : m + 1)); setDepAmt((a) => a || 25); }} style={s.step}><Text style={s.stepText}>+</Text></Pressable>
      </View>
      {depParty ? (
        <View style={s.slotWrap}>
          {[10, 20, 25, 50, 100].map((a) => <Chip key={a} testID={`ds-dep-amt-${a}`} on={depAmt === a} onPress={() => { save.reset(); setDepAmt(a); }} label={`$${a}`} />)}
        </View>
      ) : null}
      <Text style={s.muted}>Closed every</Text>
      <View style={s.slotWrap}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w, i) => (
          <Chip key={w} testID={`ds-closed-wd-${i}`} on={weekdays.includes(i)} label={w}
            onPress={() => { save.reset(); setWeekdays((ws) => (ws.includes(i) ? ws.filter((x) => x !== i) : [...ws, i])); }} />
        ))}
      </View>
      <Text style={s.muted}>Closed dates (holidays, private events) — tap to block</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {upcoming.map((d) => (
          <Chip key={d} testID={`ds-closed-date-${d}`} on={dates.includes(d)} label={niceDay(d)}
            onPress={() => { save.reset(); setDates((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d])); }} />
        ))}
      </ScrollView>
      <Pressable testID={`ds-save-${vid}`} disabled={save.isPending || close < open} onPress={() => save.mutate()} style={s.btn}>
        <Text style={s.btnText}>{save.isPending ? "Saving…" : save.isSuccess ? "Saved ✓" : "Save dinner settings"}</Text>
      </Pressable>
      {save.error ? <Text style={s.err}>{save.error.message}</Text> : null}
    </View>
  );
}

export function DinnerRow({ d, actions }: { d: Dinner; actions?: React.ReactNode }) {
  return (
    <View style={s.row} testID={`dinner-${d.id}`}>
      <Text style={s.text}>{d.venue_name} · {niceDay(d.date)} {label12(d.time)} · {d.party} guests</Text>
      <Text style={s.muted}>{[d.guest_name, d.status.replace("_", " "), d.event_title ? `then ${d.event_title}` : null, d.note,
        d.deposit_paid ? `$${(d.deposit ?? 0).toFixed(0)} deposit paid` : null,
        d.deposit_refund ? ({ kept: "deposit kept (late cancel)", refund_pending: "deposit refund processing", refunded: "deposit refunded" } as Record<string, string>)[d.deposit_refund] : null,
        d.deposit_paid && !d.past && ["requested", "confirmed"].includes(d.status) ? "cancel 24h+ ahead for a deposit refund" : null].filter(Boolean).join(" · ")}</Text>
      {actions}
    </View>
  );
}

export { label12, niceDay };

export const s = StyleSheet.create({
  section: { color: colors.onSurface, fontSize: 18, fontWeight: "800", marginTop: spacing.md },
  headRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  text: { color: colors.onSurface, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 12 },
  err: { color: colors.error, fontSize: 13 },
  chip: { minHeight: 44, minWidth: 56, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurface, fontWeight: "700", fontSize: 13 },
  chipTextOn: { color: colors.onBrandPrimary },
  chipSub: { color: colors.muted, fontSize: 11 },
  partyRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  step: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  stepText: { color: colors.onSurface, fontSize: 20, fontWeight: "700" },
  partyNum: { color: colors.onSurface, fontSize: 20, fontWeight: "800", minWidth: 28, textAlign: "center" },
  input: { minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    color: colors.onSurface, backgroundColor: colors.surface, fontSize: 14, textAlignVertical: "top" },
  btn: { minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800" },
  ghost: { minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { color: colors.brandPrimary, fontWeight: "800" },
  row: { gap: 4, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider },
  slotWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
