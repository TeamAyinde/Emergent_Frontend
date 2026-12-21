import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { HappyHoursEditor } from "@/src/happy-hours";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { FormField } from "@/src/form-field";
import { PhotoButton } from "@/src/photo-button";
import { colors, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const CATS = ["Nightclub", "Lounge", "Bar", "Sports Bar", "Rooftop", "Restaurant", "Hotel", "Afterhours", "Afterparties", "Bars & Lounges", "Special Events", "Private Security"];
// -1 = no refunds (members can still cancel to free the spot)
const CANCEL_OPTIONS: [number, string][] = [[0, "Until start"], [24, "24 h before"], [48, "48 h before"], [72, "72 h before"], [-1, "No refunds"]];
const KEYS = ["description", "image_url", "gallery", "address", "website", "phone", "email", "contact_phones", "promotions", "happy_hours", "birthday_perk", "welcome_message", "cuisine", "zip", "state", "country", "ladies_fee"] as const;
type Form = Record<(typeof KEYS)[number], string>;

/** Venue owner: business profile — photos, about, address, contacts, promotions, happy hours, ladies' promoter fee. */
export default function VenueInfoEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { data: v } = useQuery({ queryKey: ["venue", id], queryFn: () => api.getVenue(id!) });
  const [f, setF] = useState<Form>(Object.fromEntries(KEYS.map((k) => [k, ""])) as Form);
  const [cat, setCat] = useState("");
  const [perk, setPerk] = useState<"" | "drink" | "entry">("");
  const [grade, setGrade] = useState<"" | "A" | "B" | "C">("");
  const [saved, setSaved] = useState(false);
  const [cancelHours, setCancelHours] = useState(24);
  const [refundTo, setRefundTo] = useState<"card" | "credit">("card");
  const [tablePct, setTablePct] = useState("");
  const [ready, setReady] = useState(false); // fill the form once; later refetches must not wipe typed edits
  useEffect(() => {
    if (!v || ready) return;
    setReady(true);
    setCat(v.category);
    setPerk((v.welcome_perk as "" | "drink" | "entry") ?? "");
    setGrade((v.health_grade as "" | "A" | "B" | "C") ?? "");
    setCancelHours(v.cancel_hours === null ? -1 : v.cancel_hours ?? 24);
    setRefundTo(v.cancel_refund_to ?? "card");
    setTablePct(v.table_commission_pct ? String(v.table_commission_pct) : "");
    setF({
      description: v.description ?? "", image_url: v.image_url ?? "", gallery: (v.gallery ?? []).join("\n"), address: v.address ?? "",
      website: v.website ?? "", phone: v.phone ?? "", email: v.email ?? "", contact_phones: (v.contact_phones ?? []).join(", "),
      promotions: v.promotions ?? "", happy_hours: v.happy_hours ?? "", birthday_perk: v.birthday_perk ?? "", welcome_message: v.welcome_message ?? "", cuisine: v.cuisine ?? "", zip: v.zip ?? "", state: v.state ?? "", country: v.country ?? "", ladies_fee: v.ladies_fee ? String(v.ladies_fee) : "",
    });
  }, [v, ready]);
  const save = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = { category: cat, welcome_perk: perk, health_grade: grade, cancel_hours: cancelHours, cancel_refund_to: refundTo };
      if (tablePct.trim()) body.table_commission_pct = Number(tablePct);
      for (const k of KEYS) {
        const val = f[k].trim();
        if (!val && k !== "welcome_message") continue; // an empty welcome message clears it (default greeting is used)
        body[k] = k === "gallery" ? val.split(/[\s,]+/).filter((u) => /^https?:\/\//.test(u)).slice(0, 6)
          : k === "contact_phones" ? val.split(",").map((p) => p.trim()).filter(Boolean).slice(0, 4)
          : k === "ladies_fee" ? Number(val) : val;
      }
      return api.saveVenueInfo(id!, body);
    },
    onSuccess: () => { setSaved(true); qc.invalidateQueries({ queryKey: ["venue", id] }); qc.invalidateQueries({ queryKey: ["host-venues"] }); },
  });
  const set = (k: keyof Form) => (t: string) => { setSaved(false); setF((p) => ({ ...p, [k]: t })); };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="venue-info-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/host"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>{v?.name ?? "Venue"} info</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}>
        <Text style={styles.label}>SECTION / CATEGORY</Text>
        <View style={styles.chips}>
          {CATS.map((c) => (
            <Pressable key={c} testID={`venue-cat-${c}`} onPress={() => { setSaved(false); setCat(c); }} style={[styles.chip, cat === c && styles.chipOn]}>
              <Text style={[styles.chipText, cat === c && styles.chipTextOn]}>{c}</Text>
            </Pressable>
          ))}
        </View>
        <FormField label="ABOUT YOUR BUSINESS" testID="vi-description" value={f.description} onChangeText={set("description")} multiline />
        <FormField label="MAIN PHOTO LINK" testID="vi-image" value={f.image_url} onChangeText={set("image_url")} autoCapitalize="none" />
        <PhotoButton testID="vi-image-upload" label="Upload main photo" onUploaded={(u) => setF((p) => ({ ...p, image_url: u }))} />
        <FormField label="GALLERY PHOTO LINKS (UP TO 6)" testID="vi-gallery" value={f.gallery} onChangeText={set("gallery")} multiline autoCapitalize="none" />
        <PhotoButton testID="vi-gallery-upload" label="Add gallery photo" onUploaded={(u) => setF((p) => ({ ...p, gallery: p.gallery.trim() ? `${p.gallery.trim()}\n${u}` : u }))} />
        <FormField label="ADDRESS" testID="vi-address" value={f.address} onChangeText={set("address")} placeholder="123 Sunset Blvd, Los Angeles, CA" />
        <FormField label="ZIP / POSTAL CODE" testID="vi-zip" value={f.zip} onChangeText={set("zip")} maxLength={12} placeholder="90028" />
        <FormField label="STATE / REGION" testID="vi-state" value={f.state} onChangeText={set("state")} maxLength={40} placeholder="CA" />
        <FormField label="COUNTRY" testID="vi-country" value={f.country} onChangeText={set("country")} maxLength={60} placeholder="USA" />
        <FormField label="WEBSITE" testID="vi-website" value={f.website} onChangeText={set("website")} placeholder="https://" autoCapitalize="none" />
        <FormField label="PHONE" testID="vi-phone" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" />
        <FormField label="OTHER CONTACT PHONES (COMMA SEPARATED)" testID="vi-contacts" value={f.contact_phones} onChangeText={set("contact_phones")} />
        <FormField label="EMAIL" testID="vi-email" value={f.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" />
        <FormField label="PROMOTION / DEAL" testID="vi-promotions" value={f.promotions} onChangeText={set("promotions")} placeholder="2-for-1 bottles every Friday" multiline />
        <FormField label="HAPPY HOURS" testID="vi-happy" value={f.happy_hours} onChangeText={set("happy_hours")} placeholder="Mon–Thu 5–8pm" />
        <FormField label="BIRTHDAY PERK" testID="vi-bday" value={f.birthday_perk} onChangeText={set("birthday_perk")} maxLength={120}
          placeholder="Free bottle for your birthday week" />
        <FormField label="WELCOME MESSAGE FOR NEW FOLLOWERS" testID="vi-welcome" value={f.welcome_message} onChangeText={set("welcome_message")} maxLength={200}
          placeholder="Thanks for following! Show this at the door for priority entry." multiline />
        {/restaurant/i.test(cat) ? (
          <>
            <FormField label="CUISINE" testID="vi-cuisine" value={f.cuisine} onChangeText={set("cuisine")} maxLength={60} placeholder="Italian, Sushi, Steakhouse…" />
            <Text style={styles.perkLabel}>HEALTH INSPECTION GRADE (A-grade restaurants appear on the Restaurants board)</Text>
            <View style={styles.perkRow}>
              {(["", "A", "B", "C"] as const).map((g) => (
                <Pressable key={g || "none"} testID={`vi-grade-${g || "none"}`} onPress={() => { setSaved(false); setGrade(g); }}
                  style={[styles.perkChip, grade === g && styles.perkOn]}>
                  <Text style={[styles.perkText, grade === g && { color: colors.onBrandPrimary }]}>{g || "Not set"}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        <Text style={styles.perkLabel}>WELCOME GIFT FOR NEW FOLLOWERS</Text>
        <View style={styles.perkRow}>
          {([["", "None"], ["drink", "🥂 Free drink"], ["entry", "🎟 Free entry"]] as const).map(([k, label]) => (
            <Pressable key={k || "none"} testID={`vi-welcome-perk-${k || "none"}`} onPress={() => { setSaved(false); setPerk(k); }}
              style={[styles.perkChip, perk === k && styles.perkOn]}>
              <Text style={[styles.perkText, perk === k && { color: colors.onBrandPrimary }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <FormField label="PAY PROMOTERS PER WOMAN THEY BRING (USD, $10–$20 TYPICAL)" testID="vi-ladies-fee" value={f.ladies_fee} onChangeText={set("ladies_fee")} keyboardType="decimal-pad" placeholder="10" />
        <FormField label="PROMOTER COMMISSION ON TABLES & BOTTLES (%, 10–20)" testID="vi-table-pct" value={tablePct} onChangeText={(t) => { setSaved(false); setTablePct(t); }} keyboardType="decimal-pad" placeholder="10" />
        <Text style={styles.perkLabel}>CANCELLATION: FULL REFUND IF THE GUEST CANCELS…</Text>
        <View style={styles.perkRow}>
          {CANCEL_OPTIONS.map(([h, label]) => (
            <Pressable key={h} testID={`vi-cancel-${h}`} onPress={() => { setSaved(false); setCancelHours(h); }}
              style={[styles.perkChip, cancelHours === h && styles.perkOn]}>
              <Text style={[styles.perkText, cancelHours === h && { color: colors.onBrandPrimary }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {cancelHours !== -1 ? (
          <View style={styles.perkRow}>
            {([["card", "Refund to card"], ["credit", "Refund as Nocturne credit"]] as const).map(([k, label]) => (
              <Pressable key={k} testID={`vi-refund-${k}`} onPress={() => { setSaved(false); setRefundTo(k); }}
                style={[styles.perkChip, refundTo === k && styles.perkOn]}>
                <Text style={[styles.perkText, refundTo === k && { color: colors.onBrandPrimary }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <LuxButton testID="vi-save" label="Save venue info" onPress={() => save.mutate()} loading={save.isPending} />
        {save.error ? <Text style={styles.err} testID="vi-error">{save.error.message}</Text> : null}
        {saved ? <Text style={styles.ok} testID="vi-saved">Saved ✓ Guests see this on your venue page; new followers get your welcome message.</Text> : null}
        {id ? <HappyHoursEditor venueId={id} /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  label: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, height: 40, borderRadius: radius.pill, justifyContent: "center", borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { borderColor: colors.brandPrimary, backgroundColor: colors.brandTertiary },
  chipText: { color: colors.muted, fontWeight: "700", fontSize: 13 },
  chipTextOn: { color: colors.brandPrimary },
  err: { color: colors.error, fontSize: 13 },
  ok: { color: colors.success, fontSize: 13, fontWeight: "700" },
  perkLabel: { color: colors.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  perkRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  perkChip: { minHeight: 44, minWidth: 44, alignItems: "center", paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  perkOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  perkText: { color: colors.onSurfaceSecondary, fontWeight: "700", fontSize: 13 },
});
