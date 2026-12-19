import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, DINING_KINDS, PARTNER_LABELS, PartnerInput } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const CATS = Object.keys(PARTNER_LABELS);
const UNITS = ["hour", "night", "day", "seat"];
const LEVELS = ["bronze", "silver", "gold"];

function Choice({ options, value, onChange, label, testID }: {
  options: string[]; value: string; onChange: (v: string) => void; label: (v: string) => string; testID: string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
      {options.map((o) => (
        <Pressable key={o} testID={`${testID}-${o}`} onPress={() => onChange(o)} style={[styles.chip, value === o && styles.chipOn]}>
          <Text style={[styles.chipText, value === o && styles.chipTextOn]}>{label(o)}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function PartnerEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [name, setName] = useState("");
  const [category, setCategory] = useState("limo");
  const [city, setCity] = useState("");
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [publicPrice, setPublicPrice] = useState("");
  const [unit, setUnit] = useState("hour");
  const [rating, setRating] = useState("5.0");
  const [level, setLevel] = useState("bronze");
  const [kind, setKind] = useState("fine_dining");
  const [country, setCountry] = useState("");
  const [accolade, setAccolade] = useState("");
  const isDining = category === "fine_dining";
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const { data: existing } = useQuery({
    queryKey: ["partner", id],
    queryFn: () => api.getPartner(id!),
    enabled: !!id && isAdmin,
  });
  useEffect(() => {
    if (!existing) return;
    setName(existing.name);
    setCategory(existing.category);
    setCity(existing.city);
    setImage(existing.image_url);
    setDescription(existing.description);
    setPrice(String(existing.base_price));
    setPublicPrice(existing.public_price ? String(existing.public_price) : "");
    setUnit(existing.price_unit);
    setRating(String(existing.rating));
    setLevel(existing.min_level || "bronze");
    setKind(existing.kind || "fine_dining");
    setCountry(existing.country || "");
    setAccolade(existing.accolade || "");
  }, [existing]);

  function refresh() {
    qc.invalidateQueries({ queryKey: ["partners"] });
    if (id) qc.invalidateQueries({ queryKey: ["partner", id] });
  }

  async function onSave() {
    const base = Number(price);
    const pub = publicPrice.trim() ? Number(publicPrice) : 0;
    const rate = Number(rating);
    if (name.trim().length < 2) return setMsg({ ok: false, text: "Enter the partner's name" });
    if (city.trim().length < 2) return setMsg({ ok: false, text: "Enter the city" });
    if (!image.trim().startsWith("https://")) return setMsg({ ok: false, text: "Image must be an https:// link" });
    if (description.trim().length < 10) return setMsg({ ok: false, text: "Description needs at least 10 characters" });
    if (!(base > 0)) return setMsg({ ok: false, text: "Enter a member price above 0" });
    if (Number.isNaN(pub) || pub < 0) return setMsg({ ok: false, text: "Public price must be a number" });
    if (Number.isNaN(rate) || rate < 0 || rate > 5) return setMsg({ ok: false, text: "Rating must be between 0 and 5" });

    const payload: PartnerInput = {
      name: name.trim(), category, city: city.trim(), image_url: image.trim(), description: description.trim(),
      base_price: base, public_price: pub, price_unit: unit, rating: rate, min_level: level,
      kind: isDining ? kind : null, country: country.trim() || null, accolade: accolade.trim() || null,
    };
    setSaving(true);
    setMsg(null);
    try {
      if (id) {
        await api.adminUpdatePartner(id, payload);
        setMsg({ ok: true, text: "Saved. Members see the change now." });
      } else {
        const created = await api.adminCreatePartner(payload);
        router.setParams({ id: created.id });
        setMsg({ ok: true, text: "Partner added to Luxe Services." });
      }
      refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!id) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    try {
      await api.adminDeletePartner(id);
      refresh();
      router.back();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Delete failed" });
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return (
      <View style={[styles.root, { alignItems: "center", justifyContent: "center" }]}>
        <Text style={{ color: colors.muted }}>Admins only.</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="partner-edit-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle}>{id ? "Edit partner" : "New partner"}</Text>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing["2xl"], gap: spacing.md }}
      >
        <Text style={styles.label}>Category</Text>
        <Choice testID="pe-cat" options={CATS} value={category} onChange={setCategory} label={(c) => PARTNER_LABELS[c] ?? c} />

        {isDining ? (
          <>
            <Text style={styles.label}>Type</Text>
            <Choice testID="pe-kind" options={Object.keys(DINING_KINDS)} value={kind} onChange={setKind} label={(k) => DINING_KINDS[k] ?? k} />
          </>
        ) : null}

        <Text style={styles.label}>Name</Text>
        <TextInput testID="pe-name" value={name} onChangeText={setName} placeholder="e.g. Royal Stretch Limousines" placeholderTextColor={colors.muted} style={styles.input} />

        <Text style={styles.label}>City</Text>
        <TextInput testID="pe-city" value={city} onChangeText={setCity} placeholder="e.g. Los Angeles" placeholderTextColor={colors.muted} style={styles.input} />

        <Text style={styles.label}>Country</Text>
        <TextInput testID="pe-country" value={country} onChangeText={setCountry} placeholder="Optional, e.g. USA" placeholderTextColor={colors.muted} style={styles.input} />

        {isDining ? (
          <>
            <Text style={styles.label}>Accolade</Text>
            <TextInput testID="pe-accolade" value={accolade} onChangeText={setAccolade} placeholder="Optional, e.g. 2 Michelin stars" placeholderTextColor={colors.muted} style={styles.input} />
          </>
        ) : null}

        <Text style={styles.label}>Photo link</Text>
        <TextInput testID="pe-image" value={image} onChangeText={setImage} autoCapitalize="none" placeholder="https://…" placeholderTextColor={colors.muted} style={styles.input} />
        {image.startsWith("https://") ? <Image source={{ uri: image }} style={styles.preview} contentFit="cover" /> : null}

        <Text style={styles.label}>Description</Text>
        <TextInput
          testID="pe-desc" value={description} onChangeText={setDescription} multiline
          placeholder="What members get, who it suits" placeholderTextColor={colors.muted}
          style={[styles.input, { minHeight: 110, textAlignVertical: "top" }]}
        />

        <Text style={styles.label}>Priced per</Text>
        <Choice testID="pe-unit" options={UNITS} value={unit} onChange={setUnit} label={cap} />

        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={styles.label}>Member price ($)</Text>
            <TextInput testID="pe-price" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="220" placeholderTextColor={colors.muted} style={styles.input} />
          </View>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={styles.label}>Public price ($)</Text>
            <TextInput testID="pe-public" value={publicPrice} onChangeText={setPublicPrice} keyboardType="decimal-pad" placeholder="Optional" placeholderTextColor={colors.muted} style={styles.input} />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: spacing.md, alignItems: "flex-end" }}>
          <View style={{ width: 110, gap: spacing.sm }}>
            <Text style={styles.label}>Rating</Text>
            <TextInput testID="pe-rating" value={rating} onChangeText={setRating} keyboardType="decimal-pad" style={styles.input} />
          </View>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={styles.label}>Minimum level</Text>
            <Choice testID="pe-level" options={LEVELS} value={level} onChange={setLevel} label={cap} />
          </View>
        </View>

        {msg ? <Text testID="pe-msg" style={{ color: msg.ok ? colors.success : colors.error }}>{msg.text}</Text> : null}
        <LuxButton testID="pe-save" label={saving ? "Saving…" : id ? "Save changes" : "Add partner"} onPress={onSave} loading={saving} />
        {id ? (
          <LuxButton
            testID="pe-delete"
            variant="danger"
            label={confirmDelete ? "Tap again to remove permanently" : "Remove partner"}
            onPress={onDelete}
            disabled={saving}
          />
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  headerTitle: { color: colors.onSurface, fontSize: 17, fontWeight: "700" },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary,
    borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center",
  },
  label: { color: colors.muted, fontSize: 12, letterSpacing: 1, textTransform: "uppercase", marginTop: spacing.xs },
  input: {
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, paddingVertical: 14, color: colors.onSurface, fontSize: 15,
  },
  chip: {
    paddingHorizontal: spacing.lg, height: 40, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center",
  },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontWeight: "700" },
  chipTextOn: { color: colors.onBrandPrimary },
  preview: { width: "100%", height: 170, borderRadius: radius.lg, backgroundColor: colors.surfaceTertiary },
});
