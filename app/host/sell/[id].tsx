import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, TierEdit, TrackLink } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { CopiedBanner, shareLink } from "@/src/share-link";
import { LuxButton } from "@/src/ui";

type Tab = "tickets" | "codes" | "links" | "comps" | "settings";
const TABS: [Tab, string][] = [["tickets", "Tickets"], ["codes", "Codes"], ["links", "Links"], ["comps", "Comps"], ["settings", "Settings"]];

/** Host selling tools for one event: ticket types, discount codes, tracking links, comp list, kickback, private, export. */
export default function SellingTools() {
  const { id, tab: tabParam } = useLocalSearchParams<{ id: string; tab?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>((TABS.find(([k]) => k === tabParam)?.[0]) ?? "tickets");
  const { data: ev } = useQuery({ queryKey: ["event", id, ""], queryFn: () => api.getEvent(id!) });
  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="sell-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.headerTitle}>Selling tools</Text>
          <Text style={styles.muted} numberOfLines={1}>{ev?.title ?? ""}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={{ flexGrow: 0, flexShrink: 0, minHeight: 56 }}>
        {TABS.map(([k, label]) => (
          <Pressable key={k} testID={`sell-tab-${k}`} onPress={() => setTab(k)} style={[styles.chip, tab === k && styles.chipOn]}>
            <Text style={[styles.chipText, tab === k && styles.chipTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["3xl"] }} keyboardShouldPersistTaps="handled">
        {!ev ? <ActivityIndicator color={colors.brandPrimary} /> : tab === "tickets" ? <TiersTab eventId={id!} /> : tab === "codes" ? <CodesTab eventId={id!} />
          : tab === "links" ? <LinksTab eventId={id!} title={ev.title} /> : tab === "comps" ? <CompsTab eventId={id!} title={ev.title} /> : <SettingsTab eventId={id!} />}
      </ScrollView>
    </View>
  );
}

// ---------------- Ticket types ----------------

type Row = { id?: string; name: string; price: string; quantity: string; ends: string; after_previous: boolean; hidden: boolean };
const fmtLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const parseLocal = (s: string): string | null | "bad" => {
  if (!s.trim()) return null;
  const m = s.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?$/);
  if (!m) return "bad";
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 23), +(m[5] ?? 59)).toISOString();
};

function TiersTab({ eventId }: { eventId: string }) {
  const qc = useQueryClient();
  const { data: saved } = useQuery({ queryKey: ["host-tiers", eventId], queryFn: () => api.hostTiers(eventId) });
  const [edited, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState("");
  // the form starts from what's saved; once the host types, their edits take over until the next save
  const rows: Row[] | null = edited ?? (saved ? saved.map((t) => ({
    id: t.id, name: t.name, price: String(t.price), quantity: t.quantity != null ? String(t.quantity) : "",
    ends: fmtLocal(t.ends_at), after_previous: t.after_previous, hidden: t.hidden,
  })) : null);
  const save = useMutation({
    mutationFn: async () => {
      const tiers: TierEdit[] = [];
      for (const r of rows ?? []) {
        const price = parseFloat(r.price);
        if (!r.name.trim() || Number.isNaN(price)) throw new Error("Every ticket type needs a name and a price");
        const ends = parseLocal(r.ends);
        if (ends === "bad") throw new Error(`${r.name}: write the sales end like 2026-12-31 22:00`);
        tiers.push({ id: r.id, name: r.name.trim(), price, quantity: r.quantity.trim() ? parseInt(r.quantity, 10) : null,
          ends_at: ends, after_previous: r.after_previous, hidden: r.hidden });
      }
      return api.setTiers(eventId, tiers);
    },
    onSuccess: () => {
      setMsg("Saved ✓");
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      qc.invalidateQueries({ queryKey: ["host-tiers", eventId] });
      setRows(null);
    },
    onError: (e) => setMsg(e instanceof Error ? e.message : "Couldn't save"),
  });
  if (!rows) return <ActivityIndicator color={colors.brandPrimary} />;
  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <>
      <Text style={styles.help}>
        Sell early bird, general, VIP and at-the-door tickets. Turn on “Opens after the one above” and the next type goes on sale
        by itself when the one above sells out or its sale ends. With no ticket types, the event&apos;s single price is used.
      </Text>
      {saved?.length ? (
        <Text style={styles.muted}>Sold so far: {saved.map((t) => `${t.name} ${t.sold}${t.quantity != null ? `/${t.quantity}` : ""}${t.on_sale ? " (on sale)" : ""}`).join(" · ")}</Text>
      ) : null}
      {rows.map((r, i) => (
        <View key={r.id ?? `new-${i}`} style={styles.card} testID={`tier-row-${i}`}>
          <View style={styles.rowBetween}>
            <TextInput value={r.name} onChangeText={(t) => set(i, { name: t })} placeholder="Name (e.g. Early bird)" placeholderTextColor={colors.muted}
              style={[styles.input, { flex: 1 }]} testID={`tier-name-${i}`} />
            <Pressable hitSlop={8} onPress={() => setRows(rows.filter((_, j) => j !== i))} testID={`tier-remove-${i}`}>
              <FeatherIcon name="trash-2" size={18} color={colors.muted} />
            </Pressable>
          </View>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.fieldLabel}>Price ($)</Text>
              <TextInput value={r.price} onChangeText={(t) => set(i, { price: t })} placeholder="0 = free" placeholderTextColor={colors.muted}
                keyboardType="decimal-pad" style={styles.input} testID={`tier-price-${i}`} />
            </View>
            <View style={{ flex: 1.3, gap: 4 }}>
              <Text style={styles.fieldLabel}>How many</Text>
              <TextInput value={r.quantity} onChangeText={(t) => set(i, { quantity: t.replace(/\D/g, "") })} placeholder="Blank = no limit"
                placeholderTextColor={colors.muted} keyboardType="number-pad" style={styles.input} testID={`tier-qty-${i}`} />
            </View>
          </View>
          <Text style={styles.fieldLabel}>Sale ends (optional, your time)</Text>
          <TextInput value={r.ends} onChangeText={(t) => set(i, { ends: t })} placeholder="2026-12-31 22:00"
            placeholderTextColor={colors.muted} style={styles.input} testID={`tier-ends-${i}`} />
          {i > 0 ? <Toggle label="Opens after the one above sells out or ends" value={r.after_previous} onChange={(v) => set(i, { after_previous: v })} /> : null}
          <Toggle label="Hidden (stop selling this type)" value={r.hidden} onChange={(v) => set(i, { hidden: v })} />
        </View>
      ))}
      <View style={styles.rowBetween}>
        {[["Early bird", "", ""], ["General", "", ""], ["VIP", "", ""], ["At the door", "", ""]].map(([n]) => (
          <Pressable key={n} onPress={() => setRows([...rows, { name: n, price: "", quantity: "", ends: "", after_previous: n === "General" && rows.length > 0, hidden: false }])}
            style={styles.addChip} testID={`tier-add-${n}`}>
            <Text style={styles.addChipText}>+ {n}</Text>
          </Pressable>
        ))}
      </View>
      {msg ? <Text style={msg.endsWith("✓") ? styles.ok : styles.err}>{msg}</Text> : null}
      <LuxButton testID="tiers-save" label="Save ticket types" loading={save.isPending} onPress={() => { setMsg(""); save.mutate(); }} />
    </>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} style={styles.toggleRow}>
      <View style={[styles.box, value && styles.boxOn]}>{value ? <FeatherIcon name="check" size={14} color={colors.onBrandPrimary} /> : null}</View>
      <Text style={[styles.body, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

// ---------------- Discount codes ----------------

function CodesTab({ eventId }: { eventId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["promo-codes", eventId], queryFn: () => api.promoCodes(eventId) });
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"pct" | "amount">("pct");
  const [value, setValue] = useState("");
  const [uses, setUses] = useState("");
  const [allEvents, setAllEvents] = useState(false);
  const create = useMutation({
    mutationFn: () => api.createPromo({ code, kind, value: parseFloat(value), event_id: allEvents ? null : eventId, max_uses: uses ? parseInt(uses, 10) : null }),
    onSuccess: () => {
      setCode(""); setValue(""); setUses("");
      qc.invalidateQueries({ queryKey: ["promo-codes", eventId] });
    },
  });
  const end = useMutation({ mutationFn: (pid: string) => api.endPromo(pid), onSuccess: () => qc.invalidateQueries({ queryKey: ["promo-codes", eventId] }) });
  return (
    <>
      <Text style={styles.help}>Give a code to friends, a promoter or a brand partner. Guests type it on the event page to get the discount.</Text>
      <View style={styles.card}>
        <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} placeholder="CODE (e.g. VIP20)"
          placeholderTextColor={colors.muted} autoCapitalize="characters" style={styles.input} testID="promo-code" />
        <View style={styles.rowBetween}>
          {(["pct", "amount"] as const).map((k) => (
            <Pressable key={k} onPress={() => setKind(k)} style={[styles.chip, { flex: 1, alignItems: "center" }, kind === k && styles.chipOn]}>
              <Text style={[styles.chipText, kind === k && styles.chipTextOn]}>{k === "pct" ? "% off" : "$ off each ticket"}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.rowBetween}>
          <TextInput value={value} onChangeText={setValue} placeholder={kind === "pct" ? "e.g. 20" : "e.g. 10"} placeholderTextColor={colors.muted}
            keyboardType="decimal-pad" style={[styles.input, { flex: 1 }]} testID="promo-value" />
          <TextInput value={uses} onChangeText={(t) => setUses(t.replace(/\D/g, ""))} placeholder="Max uses (optional)" placeholderTextColor={colors.muted}
            keyboardType="number-pad" style={[styles.input, { flex: 1.3 }]} testID="promo-uses" />
        </View>
        <Toggle label="Works for all my events" value={allEvents} onChange={setAllEvents} />
        {create.error ? <Text style={styles.err}>{create.error.message}</Text> : null}
        <LuxButton testID="promo-create" label="Create code" loading={create.isPending} onPress={() => create.mutate()} />
      </View>
      {(data ?? []).map((p) => (
        <View key={p.id} style={[styles.card, !p.active && { opacity: 0.5 }]} testID={`promo-${p.code}`}>
          <View style={styles.rowBetween}>
            <Text style={styles.title}>{p.code}</Text>
            <Text style={styles.stat}>{p.kind === "pct" ? `${p.value}% off` : `$${p.value} off`}</Text>
          </View>
          <Text style={styles.muted}>
            {p.event_id ? "This event" : "All your events"} · used {p.uses}{p.max_uses ? ` of ${p.max_uses}` : ""} times · {p.tickets} tickets
            {!p.active ? " · ended" : ""}
          </Text>
          {p.active ? <Pressable onPress={() => end.mutate(p.id)}><Text style={styles.link}>End this code</Text></Pressable> : null}
        </View>
      ))}
    </>
  );
}

// ---------------- Tracking links ----------------

function shareLink_(eventId: string, code: string) {
  return `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/invite/${eventId}?src=${code}`;
}

function LinksTab({ eventId, title }: { eventId: string; title: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["track-links", eventId], queryFn: () => api.trackLinks(eventId) });
  const [label, setLabel] = useState("");
  const [qr, setQr] = useState<TrackLink | null>(null);
  const [note, setNote] = useState("");
  const create = useMutation({
    mutationFn: () => api.createTrackLink(eventId, label.trim()),
    onSuccess: () => { setLabel(""); qc.invalidateQueries({ queryKey: ["track-links", eventId] }); },
  });
  const del = useMutation({ mutationFn: (lid: string) => api.deleteTrackLink(eventId, lid), onSuccess: () => qc.invalidateQueries({ queryKey: ["track-links", eventId] }) });
  const [copied, setCopied] = useState(false);
  const copy = async (l: TrackLink) => {
    setNote("");
    const r = await shareLink(shareLink_(eventId, l.code), title);
    if (r === "copied") setCopied(true);
    if (r === "failed") setNote(shareLink_(eventId, l.code));
  };

  return (
    <>
      <Text style={styles.help}>Make one link per place you post (Instagram bio, TikTok, flyers, a DJ). See which one sells. Each link also has a QR code for flyers.</Text>
      <View style={[styles.card, styles.rowBetween]}>
        <TextInput value={label} onChangeText={setLabel} placeholder="Where it goes (e.g. Instagram)" placeholderTextColor={colors.muted}
          style={[styles.input, { flex: 1 }]} testID="link-label" />
        <Pressable onPress={() => label.trim() && create.mutate()} style={styles.applyBtn} testID="link-create">
          <Text style={styles.applyText}>Add</Text>
        </Pressable>
      </View>
      {create.error ? <Text style={styles.err}>{create.error.message}</Text> : null}
      <CopiedBanner show={copied} onHide={() => setCopied(false)} />
      {note ? <Text style={styles.ok} selectable>{note}</Text> : null}
      {(data ?? []).map((l) => (
        <View key={l.id} style={styles.card} testID={`link-${l.code}`}>
          <View style={styles.rowBetween}>
            <Text style={styles.title}>{l.label}</Text>
            <Text style={styles.stat}>${l.revenue.toFixed(0)}</Text>
          </View>
          <Text style={styles.muted}>{l.clicks} clicks · {l.orders} orders · {l.tickets} tickets</Text>
          <View style={styles.rowBetween}>
            <Pressable onPress={() => copy(l)} style={styles.smallBtn}><Text style={styles.smallBtnText}>Share link</Text></Pressable>
            <Pressable onPress={() => setQr(l)} style={styles.smallBtn}><Text style={styles.smallBtnText}>QR code</Text></Pressable>
            <Pressable onPress={() => del.mutate(l.id)} hitSlop={8}><FeatherIcon name="trash-2" size={18} color={colors.muted} /></Pressable>
          </View>
        </View>
      ))}
      <Modal visible={!!qr} transparent animationType="fade" onRequestClose={() => setQr(null)}>
        <Pressable style={styles.backdrop} onPress={() => setQr(null)}>
          <View style={styles.qrCard}>
            <Text style={styles.title}>{qr?.label}</Text>
            <View style={{ padding: 12, backgroundColor: "#fff", borderRadius: 12 }}>
              {qr ? <QRCode value={shareLink_(eventId, qr.code)} size={220} /> : null}
            </View>
            <Text style={styles.muted}>Screenshot this for your flyer. Scans count as clicks on “{qr?.label}”.</Text>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// ---------------- Comp list + export ----------------

function CompsTab({ eventId, title }: { eventId: string; title: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["comps", eventId], queryFn: () => api.comps(eventId) });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [qty, setQty] = useState("1");
  const [exportMsg, setExportMsg] = useState("");
  const inv = () => qc.invalidateQueries({ queryKey: ["comps", eventId] });
  const add = useMutation({
    mutationFn: () => api.addComp(eventId, { name: name.trim(), email: email.trim() || undefined, quantity: Math.max(1, parseInt(qty || "1", 10)) }),
    onSuccess: () => { setName(""); setEmail(""); setQty("1"); inv(); },
  });
  const toggle = useMutation({ mutationFn: (cid: string) => api.toggleCompCheckin(eventId, cid), onSuccess: inv });
  const remove = useMutation({ mutationFn: (cid: string) => api.removeComp(eventId, cid), onSuccess: inv });
  const exportCsv = async () => {
    setExportMsg("");
    try {
      const csv = await api.attendeesCsv(eventId);
      const rows = Math.max(0, csv.trim().split("\n").length - 1);
      const file = `${title.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}-guests.csv`;
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        const a = document.createElement("a");
        a.href = url; a.download = file; a.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ message: csv, title: file });
      }
      setExportMsg(`Exported ${rows} guest${rows === 1 ? "" : "s"} ✓`);
    } catch (e) {
      setExportMsg(e instanceof Error ? e.message : "Export failed");
    }
  };
  const total = (data ?? []).reduce((a, c) => a + c.quantity, 0);
  return (
    <>
      <Text style={styles.help}>Add free guests (DJs, friends, press). If their email has a Nocturne account they get a ticket with a QR code; otherwise we email them and they give their name at the door.</Text>
      <View style={styles.card}>
        <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={colors.muted} style={styles.input} testID="comp-name" />
        <View style={styles.rowBetween}>
          <TextInput value={email} onChangeText={setEmail} placeholder="Email (optional)" placeholderTextColor={colors.muted} autoCapitalize="none"
            keyboardType="email-address" style={[styles.input, { flex: 2 }]} testID="comp-email" />
          <TextInput value={qty} onChangeText={(t) => setQty(t.replace(/\D/g, ""))} placeholder="Spots" placeholderTextColor={colors.muted}
            keyboardType="number-pad" style={[styles.input, { flex: 1 }]} testID="comp-qty" />
        </View>
        {add.error ? <Text style={styles.err}>{add.error.message}</Text> : null}
        <LuxButton testID="comp-add" label="Add to comp list" loading={add.isPending} onPress={() => name.trim() && add.mutate()} />
      </View>
      <Text style={styles.sectionTitle}>Comp list ({total})</Text>
      {(data ?? []).map((c) => (
        <View key={c.id} style={[styles.card, styles.rowBetween]} testID={`comp-${c.id}`}>
          <Pressable onPress={() => toggle.mutate(c.id)} hitSlop={6}>
            <View style={[styles.box, c.checked_in && styles.boxOn]}>{c.checked_in ? <FeatherIcon name="check" size={14} color={colors.onBrandPrimary} /> : null}</View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{c.name}{c.quantity > 1 ? ` +${c.quantity - 1}` : ""}</Text>
            <Text style={styles.muted}>{c.email ?? "no email"} · {c.ticket_id ? "ticket in app" : "name at the door"}{c.checked_in ? " · checked in" : ""}</Text>
          </View>
          <Pressable onPress={() => remove.mutate(c.id)} hitSlop={8}><FeatherIcon name="x" size={18} color={colors.muted} /></Pressable>
        </View>
      ))}
      <Text style={styles.sectionTitle}>Guest list export</Text>
      <Text style={styles.help}>Download everyone with a ticket (name, email, phone, ticket type, code, link, opt-in) as a CSV for Excel, Google Sheets or Mailchimp.</Text>
      <LuxButton testID="export-csv" variant="secondary" label="Download guest list (CSV)" onPress={exportCsv} />
      {exportMsg ? <Text style={exportMsg.endsWith("✓") ? styles.ok : styles.err}>{exportMsg}</Text> : null}
    </>
  );
}

// ---------------- Kickback + private ----------------

function SettingsTab({ eventId }: { eventId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["sales-settings", eventId], queryFn: () => api.salesSettings(eventId) });
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const save = useMutation({
    mutationFn: (body: { kickback_pct?: number; password?: string }) => api.saveSalesSettings(eventId, body),
    onSuccess: (r, body) => {
      qc.setQueryData(["sales-settings", eventId], r);
      qc.invalidateQueries({ queryKey: ["event", eventId] });
      setPw("");
      setMsg(body.password !== undefined ? (r.private ? "Event is private ✓" : "Event is public ✓") : "Kickback saved ✓");
    },
    onError: (e) => setMsg(e instanceof Error ? e.message : "Couldn't save"),
  });
  if (!data) return <ActivityIndicator color={colors.brandPrimary} />;
  return (
    <>
      <View style={styles.card}>
        <Text style={styles.title}>Kickback</Text>
        <Text style={styles.help}>Turn your guests into promoters: anyone with a ticket can share their link and earns this % of every ticket sold through it
          (paid as Nocturne credit, taken from your share of those tickets).</Text>
        <View style={styles.rowBetween}>
          {[0, 5, 10, 15, 20].map((p) => (
            <Pressable key={p} onPress={() => save.mutate({ kickback_pct: p })} style={[styles.chip, { flex: 1, alignItems: "center" }, data.kickback_pct === p && styles.chipOn]}
              testID={`kickback-${p}`}>
              <Text style={[styles.chipText, data.kickback_pct === p && styles.chipTextOn]}>{p ? `${p}%` : "Off"}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>Private event {data.private ? "🔒" : ""}</Text>
        <Text style={styles.help}>A private event is hidden from Explore and search. People need the link and the password to see it and get tickets.</Text>
        <TextInput value={pw} onChangeText={setPw} placeholder={data.private ? "New password" : "Set a password (4+ characters)"} placeholderTextColor={colors.muted}
          autoCapitalize="none" style={styles.input} testID="private-pw" />
        <LuxButton testID="private-save" label={data.private ? "Change password" : "Make private"} onPress={() => pw.trim() && save.mutate({ password: pw.trim() })} />
        {data.private ? <LuxButton testID="private-off" variant="secondary" label="Make public again" onPress={() => save.mutate({ password: "" })} /> : null}
      </View>
      {msg ? <Text style={msg.endsWith("✓") ? styles.ok : styles.err}>{msg}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  tabs: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, alignItems: "center" },
  fieldLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurface, fontSize: 13, fontWeight: "700" },
  chipTextOn: { color: colors.onBrandPrimary },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  title: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  sectionTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "800", marginTop: spacing.sm },
  body: { color: colors.onSurfaceSecondary, fontSize: 14 },
  help: { color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 19 },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  stat: { color: colors.brandPrimary, fontSize: 15, fontWeight: "800" },
  ok: { color: colors.success, fontSize: 13 },
  err: { color: colors.error, fontSize: 13 },
  link: { color: colors.brandPrimary, fontWeight: "700", fontSize: 13 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12, color: colors.onSurface, fontSize: 15 },
  toggleRow: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  addChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandPrimary, borderStyle: "dashed" },
  addChipText: { color: colors.brandPrimary, fontWeight: "700", fontSize: 13 },
  applyBtn: { paddingHorizontal: spacing.lg, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.brandPrimary },
  applyText: { color: colors.onBrandPrimary, fontWeight: "800" },
  smallBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  smallBtnText: { color: colors.onSurface, fontWeight: "700", fontSize: 13 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  qrCard: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, alignItems: "center", gap: spacing.md, maxWidth: 340 },
});
