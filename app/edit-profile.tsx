import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { FormField } from "@/src/form-field";
import { PhotoButton } from "@/src/photo-button";
import { colors, spacing } from "@/src/theme";
import { LuxButton } from "@/src/ui";

const urls = (s: string) => s.split(/[\s,]+/).filter((u) => /^https?:\/\//.test(u)).slice(0, 6);

/** Edit my public profile: photo, bio, gallery, Instagram, ladies' access. */
export default function EditProfile() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { refresh } = useAuth();
  const { data } = useQuery({ queryKey: ["my-profile"], queryFn: api.myProfile });
  const [f, setF] = useState({ bio: "", photo_url: "", gallery: "", instagram: "", phone: "", city: "", ladies: false, birthday: "", nearby: "" });
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (data) setF({ bio: data.bio ?? "", photo_url: data.photo_url ?? "", gallery: data.gallery.join("\n"), instagram: data.instagram ?? "", phone: "", city: data.city ?? "", ladies: data.ladies, birthday: data.birthday ?? "", nearby: (data.nearby_cities ?? []).join(", ") });
  }, [data]);
  const save = useMutation({
    mutationFn: async () => {
      if (f.birthday.trim() && !/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(f.birthday.trim())) {
        throw new Error("Enter your birthday as MM-DD, e.g. 07-14");
      }
      return api.saveProfile({
      bio: f.bio.trim(), instagram: f.instagram.trim() || undefined, city: f.city.trim() || undefined, ladies: f.ladies, birthday: f.birthday.trim(), nearby_cities: f.nearby.split(",").map((c) => c.trim()).filter(Boolean),
      gallery: urls(f.gallery), ...(f.photo_url.trim() ? { photo_url: f.photo_url.trim() } : {}),
      ...(f.phone.trim() ? { phone: f.phone.trim() } : {}),
    } as never);
    },
    onSuccess: () => { setSaved(true); qc.invalidateQueries({ queryKey: ["my-profile"] }); refresh(); },
  });
  const set = (k: keyof typeof f) => (v: string) => { setSaved(false); setF((p) => ({ ...p, [k]: v })); };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="edit-profile-back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Edit profile</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: insets.bottom + spacing["2xl"] }}>
        {f.photo_url ? <Image source={{ uri: f.photo_url }} style={styles.avatar} /> : null}
        <FormField label="PROFILE PHOTO LINK" testID="profile-photo" value={f.photo_url} onChangeText={set("photo_url")} placeholder="https://…/me.jpg" autoCapitalize="none" />
        <PhotoButton testID="profile-photo-upload" label="Upload profile photo" onUploaded={(u) => setF((p) => ({ ...p, photo_url: u }))} />
        <FormField label="BIO" testID="profile-bio" value={f.bio} onChangeText={set("bio")} placeholder="A few words so hosts recognise you" multiline maxLength={500} />
        <FormField label="GALLERY PHOTO LINKS (UP TO 6, ONE PER LINE)" testID="profile-gallery" value={f.gallery} onChangeText={set("gallery")} multiline autoCapitalize="none" />
        <PhotoButton testID="profile-gallery-upload" label="Add gallery photo" onUploaded={(u) => setF((p) => ({ ...p, gallery: p.gallery.trim() ? `${p.gallery.trim()}\n${u}` : u }))} />
        <FormField label="INSTAGRAM" testID="profile-instagram" value={f.instagram} onChangeText={set("instagram")} placeholder="@handle" autoCapitalize="none" />
        <FormField label="CITY" testID="profile-city" value={f.city} onChangeText={set("city")} />
        <FormField label="NEARBY CITIES (UP TO 5, COMMA SEPARATED)" testID="profile-nearby" value={f.nearby} onChangeText={set("nearby")}
          placeholder="West Hollywood, Santa Monica" />
        <FormField label="BIRTHDAY (MM-DD, PRIVATE) · VENUES MAY TREAT YOU" testID="profile-birthday" value={f.birthday} onChangeText={set("birthday")}
          placeholder="07-14" keyboardType="numbers-and-punctuation" maxLength={5} />
        <FormField label="PHONE (PRIVATE)" testID="profile-phone" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" placeholder="Leave blank to keep" />
        <View style={styles.switchRow}>
          <Text style={[styles.text, { flex: 1 }]}>Ladies&apos; access: free entry on Ladies Free Guest Lists (ID checked at the door)</Text>
          <Switch testID="profile-ladies" value={f.ladies} onValueChange={(v) => { setSaved(false); setF((p) => ({ ...p, ladies: v })); }}
            trackColor={{ true: colors.brandPrimary, false: colors.borderStrong }} thumbColor={colors.onSurface} />
        </View>
        <LuxButton testID="profile-save" label="Save profile" onPress={() => save.mutate()} loading={save.isPending} />
        {save.error ? <Text style={styles.err}>{save.error.message}</Text> : null}
        {saved ? <Text style={styles.ok} testID="profile-saved">Profile saved ✓</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "700", flex: 1, textAlign: "center" },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  avatar: { width: 96, height: 96, borderRadius: 48, alignSelf: "center" },
  switchRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  text: { color: colors.onSurfaceSecondary, fontSize: 14 },
  err: { color: colors.error, fontSize: 13 },
  ok: { color: colors.success, fontSize: 13, fontWeight: "700" },
});
