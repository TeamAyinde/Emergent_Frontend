import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const SAMPLE = "Name\tCategory\tAddress\tPhone\tEmail\tWebsite\tImage\nThe Room\tNightclub\t123 Sunset Blvd, Los Angeles, CA 90028\t(323) 555-0100\t\twww.theroom.com\t";

/** Admin: paste the business list (copy all cells from Excel / Google Sheets, or CSV) to create listings. */
export default function ImportListings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [city, setCity] = useState("");
  const run = useMutation({
    mutationFn: () => api.adminImportListings(text, city.trim() || undefined),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["venues"] }),
  });
  if (user?.role !== "admin") return <View style={[styles.root, { alignItems: "center", justifyContent: "center" }]}><Text style={styles.muted}>Admins only.</Text></View>;

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="import-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>Add business listings</Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAwareScrollView bottomOffset={24} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}>
        <Text style={styles.body}>
          Open the business list in Excel or Google Sheets, select everything including the header row, copy, and paste it below.
          Columns are matched by name: Name (required), Category, Address, City, State, Zip, Phone, Email, Website, Image, Description.
        </Text>
        <Text style={styles.muted}>
          Categories are sorted automatically: clubs → Clubs, bars and sport bars → Bars & Lounges, hotels → Hotels, afterhours → Afterhours.
          Running the same list again updates listings instead of duplicating them; pages a business already claimed are never overwritten.
        </Text>
        <TextInput testID="import-city" value={city} onChangeText={setCity} placeholder="City to use when a row has none (optional)"
          placeholderTextColor={colors.muted} style={styles.input} />
        <TextInput
          testID="import-text"
          value={text}
          onChangeText={setText}
          placeholder={SAMPLE}
          placeholderTextColor={colors.muted}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          style={[styles.input, styles.area]}
        />
        <LuxButton testID="import-run" label="Add listings" loading={run.isPending} disabled={text.trim().length < 5} onPress={() => run.mutate()} />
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
  area: { minHeight: 260, textAlignVertical: "top", fontFamily: "monospace" },
  result: { gap: 4, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceSecondary },
  ok: { color: colors.success, fontWeight: "700" },
  err: { color: colors.error },
});
