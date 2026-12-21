import { useQuery } from "@tanstack/react-query";
import { Image, Linking, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, Venue, VenueTapKind } from "./api";
import { colors, radius, spacing } from "./theme";

/** Venue page: business contact info, happy hours, promotions and photo gallery. */
export function VenueInfoBlock({ v }: { v: Venue }) {
  const { data: owner } = useQuery({ queryKey: ["profile", v.owner_id], queryFn: () => api.userProfile(v.owner_id!), enabled: !!v.owner_id, retry: false });
  const rows: { icon: string; text: string; url?: string; id: string; tap?: VenueTapKind }[] = [];
  if (v.address) rows.push({ id: "address", icon: "map-pin", text: v.address, url: `https://maps.google.com/?q=${encodeURIComponent(v.address)}`, tap: "directions" });
  if (v.phone) rows.push({ id: "phone", icon: "phone", text: v.phone, url: `tel:${v.phone.replace(/[^+\d]/g, "")}`, tap: "call" });
  (v.contact_phones ?? []).forEach((p, i) => rows.push({ id: `phone${i}`, icon: "phone-call", text: p, url: `tel:${p.replace(/[^+\d]/g, "")}`, tap: "call" }));
  if (v.email) rows.push({ id: "email", icon: "mail", text: v.email, url: `mailto:${v.email}`, tap: "email" });
  if (v.website) rows.push({ id: "website", icon: "globe", text: v.website.replace(/^https?:\/\//, ""), url: /^https?:\/\//i.test(v.website) ? v.website : `https://${v.website}`, tap: "website" });
  if (v.happy_hours) rows.push({ id: "happy", icon: "clock", text: `Happy hour: ${v.happy_hours}` });
  if (v.birthday_perk) rows.push({ id: "bday", icon: "gift", text: `Birthday perk: ${v.birthday_perk}` });
  if (!rows.length && !v.promotions && !owner?.bio) return null;

  return (
    <View style={styles.wrap} testID="venue-info">
      {v.promotions ? (
        <View style={styles.promo} testID="venue-promotions">
          <FeatherIcon name="zap" size={16} color={colors.onBrandPrimary} />
          <Text style={styles.promoText}>{v.promotions}</Text>
        </View>
      ) : null}
      {rows.map((r) => (
        <Pressable key={r.id} testID={`venue-${r.id}`} disabled={!r.url} onPress={() => {
          if (!r.url) return;
          if (r.tap) api.logVenueTap(v.id, r.tap);
          Linking.openURL(r.url);
        }} style={styles.row}>
          <FeatherIcon name={r.icon as "map-pin"} size={16} color={colors.brandPrimary} />
          <Text style={[styles.text, r.url && styles.link]} numberOfLines={2}>{r.text}</Text>
        </Pressable>
      ))}
      {owner?.bio ? (
        <View style={styles.row}>
          {owner.photo_url ? <Image source={{ uri: owner.photo_url }} style={styles.avatar} /> : null}
          <Text style={styles.text}>{owner.full_name.split(" ")[0]}, owner: “{owner.bio}”</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  promo: { flexDirection: "row", gap: spacing.sm, alignItems: "center", padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.brandPrimary },
  promoText: { color: colors.onBrandPrimary, fontWeight: "800", flex: 1 },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "center", minHeight: 44 },
  text: { color: colors.onSurfaceSecondary, fontSize: 14, flex: 1 },
  link: { color: colors.onSurface, textDecorationLine: "underline" },
  avatar: { width: 36, height: 36, borderRadius: 18 },
});
