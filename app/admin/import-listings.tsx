import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { AdminHeader } from "@/src/admin-header";
import { colors, fonts, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const LUXE_SAMPLE = "Name,Category,Address,City,State,Phone,Website\nProvidence,Fine Dining,5955 Melrose Ave,Los Angeles,CA,(323) 460-4170,providencela.com";
const LUXE_CATS = ["Fine Dining", "Bakery", "Patisserie", "Desserts", "Black Car", "Limousine", "Party Bus", "Exotic Car", "Mansion", "Villa", "Yacht", "Private Jet", "Helicopter", "Private Chef", "Security"];
const SAMPLE = "Name\tCategory\tAddress\tPhone\tEmail\tWebsite\tImage\nThe Room\tNightclub\t123 Sunset Blvd, Los Angeles, CA 90028\t(323) 555-0100\t\twww.theroom.com\t";

/** Admin: paste the business list (copy all cells from Excel / Google Sheets, or CSV) to create listings. */
export default function ImportListings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [city, setCity] = useState("");
  const [luxe, setLuxe] = useState(false); // Luxe services (limos, yachts, jets…) go to the Luxe tab
  const run = useMutation({
    mutationFn: () => (luxe ? api.adminImportPartners(text) : api.adminImportListings(text, city.trim() || undefined)),
    onSuccess: () => qc.invalidateQueries({ queryKey: [luxe ? "partners" : "venues"] }),
  });
  if (user?.role !== "admin") return <View style={[styles.root, { alignItems: "center", justifyContent: "center" }]}><Text style={styles.muted}>Admins only.</Text></View>;

  return (
    <View style={styles.root}>
      <AdminHeader title={"Add business listings"} subtitle="paste a list from Excel or Google Sheets" backTestID="import-back" onBack={() => router.back()} />
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}>
        <View style={styles.seg}>
          {([false, true] as const).map((l) => (
            <Pressable key={String(l)} testID={l ? "import-mode-luxe" : "import-mode-venues"} onPress={() => { setLuxe(l); run.reset(); }}
              style={[styles.segBtn, luxe === l && styles.segOn]}>
              <Text style={[styles.segText, luxe === l && styles.segTextOn]}>{l ? "Luxe services" : "Venues"}</Text>
            </Pressable>
          ))}
        </View>
        {luxe ? (
          <View style={{ gap: spacing.md }}>
            <Text style={styles.body} testID="import-luxe-help">
              Luxe services show on the Luxe tab as “Price on request” with Call and Ask concierge, until you add prices in Admin → Luxe partners.
            </Text>
            <Text style={styles.step}>1 · Put the category in the Category column</Text>
            <Text style={styles.muted}>There&apos;s no category picker: every row says where it goes. These work (Fine Cuisine = Fine Dining, Bakery, Patisserie or Desserts):</Text>
            <View style={styles.chips}>
              {LUXE_CATS.map((c) => <Text key={c} style={styles.chip}>{c}</Text>)}
            </View>
            <Text style={styles.step}>2 · Paste the whole list, header row included, in the box below</Text>
            <Text style={styles.muted}>Columns: Name, Category, City (required), plus Address, State, Country, Phone, Email, Website, Image, Description.</Text>
          </View>
        ) : null}
        {!luxe ? <Text style={styles.body}>
          Open the business list in Excel or Google Sheets, select everything including the header row, copy, and paste it below.
          Columns are matched by name: Name (required), Category, Address, City, State, Zip, Country, Phone, Email, Website, Image, Photos, Description, Price, Cuisine, Happy hours, Health grade.
        </Text> : null}
        {!luxe ? <Text style={styles.muted}>
          Categories are sorted automatically: clubs → Clubs, bars and sport bars → Bars & Lounges, hotels → Hotels, afterhours → Afterhours.
          Running the same list again updates listings instead of duplicating them; pages a business already claimed are never overwritten.
        </Text> : null}
        {!luxe ? <TextInput testID="import-city" value={city} onChangeText={setCity} placeholder="City to use when a row has none (optional)"
          placeholderTextColor={colors.muted} style={styles.input} /> : null}
        <View style={styles.pasteHead}>
          <Text style={styles.step}>{luxe ? "3 · Paste here" : "Paste here"}</Text>
          {text ? <Pressable testID="import-clear" onPress={() => { setText(""); run.reset(); }} hitSlop={8}><Text style={styles.clear}>Clear</Text></Pressable> : null}
        </View>
        <TextInput
          testID="import-text"
          value={text}
          onChangeText={setText}
          placeholder={luxe ? `Example:\n${LUXE_SAMPLE}` : `Example:\n${SAMPLE}`}
          placeholderTextColor={colors.muted}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, styles.area]}
        />
        <LuxButton testID="import-run" label={luxe ? "Add Luxe services" : "Add listings"} loading={run.isPending} disabled={text.trim().length < 5} onPress={() => run.mutate()} />
        {run.error ? <Text style={styles.err}>{run.error instanceof Error ? run.error.message : "Import failed"}</Text> : null}
        {run.data ? (
          <View style={styles.result} testID="import-result">
            <Text style={styles.ok}>{run.data.created} added · {run.data.updated} updated · {run.data.skipped.length} skipped</Text>
            {run.data.skipped.map((s) => <Text key={s} style={styles.muted}>{s}</Text>)}
          </View>
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "700" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  body: { color: colors.onSurfaceSecondary, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 12, color: colors.onSurface, fontSize: 14 },
  area: { minHeight: 220, borderStyle: "dashed", borderColor: colors.brandPrimary, textAlignVertical: "top", fontFamily: "monospace" },
  result: { gap: 4, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary },
  ok: { color: colors.success, fontWeight: "700" },
  seg: { flexDirection: "row", padding: 4, borderRadius: 999, borderWidth: 1, borderColor: colors.border },
  segBtn: { flex: 1, height: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.brandPrimary },
  segText: { color: colors.muted, fontWeight: "700" },
  segTextOn: { color: colors.onBrandPrimary },
  err: { color: colors.error },
  step: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 17, letterSpacing: -0.3 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { color: colors.onSurface, fontSize: 13, fontWeight: "600", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  pasteHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm },
  clear: { color: colors.brandPrimary, fontWeight: "700" },
});
